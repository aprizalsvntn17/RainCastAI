import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { weatherCache } from "@/lib/cache";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  ExplainRequestSchema,
  ExplainResponseSchema,
  type ExplainRequest,
} from "@/lib/schemas";

const SYSTEM_PROMPT =
  "Kamu asisten cuaca. Jelaskan HANYA berdasarkan data yang diberikan. Jangan mengarang angka. Maksimal 3 kalimat, Bahasa Indonesia santai.";

function buildUserPrompt(data: ExplainRequest): string {
  return [
    `Ringkasan cuaca untuk ${data.locationName} (${data.dayLabel}):`,
    `- Kategori hujan: ${data.category}`,
    `- Peluang hujan tertinggi: ${data.probabilityPct}%`,
    `- Perkiraan total curah hujan: ${data.precipitationMm} mm`,
    `- Waktu paling berisiko: ${data.riskyWindow} (peluang ${data.riskyWindowProbabilityPct}%)`,
    `- Suhu: ${data.tempMinC}–${data.tempMaxC}°C`,
    `- Kelembapan rata-rata: ${data.humidityPct}%`,
    `- Tutupan awan rata-rata: ${data.cloudCoverPct}%`,
    `- Tekanan udara rata-rata: ${data.pressureHpa} hPa`,
    `- Kecepatan angin rata-rata: ${data.windSpeedKmh} km/jam`,
    "",
    "Berikan penjelasan 2-3 kalimat ramah dalam Bahasa Indonesia yang menyebut waktu paling berisiko dan saran praktis (misalnya bawa payung, tunda jemuran, atau aktivitas luar aman).",
  ].join("\n");
}

type Provider = "openai" | "gemini" | "anthropic";

function detectProvider(apiKey: string): Provider {
  const configured = process.env.LLM_PROVIDER?.trim().toLowerCase();
  if (configured === "openai" || configured === "gemini" || configured === "anthropic") {
    return configured;
  }
  if (apiKey.startsWith("AIza") || apiKey.startsWith("AQ.")) return "gemini";
  if (apiKey.startsWith("sk-ant-")) return "anthropic";
  return "openai";
}

const GeminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string().optional() })),
        }),
      })
    )
    .optional(),
});

const OpenAiResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
        }),
      })
    )
    .optional(),
});

const AnthropicResponseSchema = z.object({
  content: z
    .array(
      z.object({
        type: z.string(),
        text: z.string().optional(),
      })
    )
    .optional(),
});

async function callLlmProvider(
  apiKey: string,
  payload: ExplainRequest
): Promise<{ text: string; modelUsed: string }> {
  const provider = detectProvider(apiKey);
  const userPrompt = buildUserPrompt(payload);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 14000);

  try {
    if (provider === "gemini") {
      const model = process.env.LLM_MODEL?.trim() || "gemini-3.5-flash-lite";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent`;

      const res = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 220,
          },
        }),
      });

      if (!res.ok) {
        throw new Error(`UPSTREAM_STATUS_${res.status}`);
      }

      const json: unknown = await res.json();
      const parsed = GeminiResponseSchema.safeParse(json);
      const text = parsed.success
        ? parsed.data.candidates?.[0]?.content.parts
            .map((p) => p.text ?? "")
            .join("")
            .trim()
        : "";

      if (!text) {
        throw new Error("Respons Gemini kosong.");
      }

      return { text, modelUsed: model };
    }

    if (provider === "anthropic") {
      const model = process.env.LLM_MODEL?.trim() || "claude-3-5-haiku-latest";
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 220,
          temperature: 0.4,
          system: SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }],
        }),
      });

      if (!res.ok) {
        throw new Error(`UPSTREAM_STATUS_${res.status}`);
      }

      const json: unknown = await res.json();
      const parsed = AnthropicResponseSchema.safeParse(json);
      const text = parsed.success
        ? parsed.data.content
            ?.filter((c) => c.type === "text")
            .map((c) => c.text ?? "")
            .join("")
            .trim()
        : "";

      if (!text) {
        throw new Error("Respons Anthropic kosong.");
      }

      return { text, modelUsed: model };
    }

    // OpenAI & OpenAI-compatible endpoints (Groq, OpenRouter, DeepSeek, etc.)
    const baseUrl = (
      process.env.LLM_BASE_URL?.trim() || "https://api.openai.com/v1"
    ).replace(/\/+$/, "");
    const model = process.env.LLM_MODEL?.trim() || "gpt-4o-mini";

    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.4,
        max_tokens: 220,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`UPSTREAM_STATUS_${res.status}`);
    }

    const json: unknown = await res.json();
    const parsed = OpenAiResponseSchema.safeParse(json);
    const text = parsed.success
      ? parsed.data.choices?.[0]?.message.content?.trim() ?? ""
      : "";

    if (!text) {
      throw new Error("Respons LLM kosong.");
    }

    return { text, modelUsed: model };
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: NextRequest) {
  const clientIp = getClientIp(request.headers);
  const rate = checkRateLimit(clientIp);

  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: `Terlalu banyak permintaan penjelasan AI. Coba lagi dalam ${rate.retryAfterSeconds} detik.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Body permintaan harus berupa JSON yang valid." },
      { status: 400 }
    );
  }

  const parsedBody = ExplainRequestSchema.safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "Data ringkasan cuaca tidak lengkap atau tidak valid." },
      { status: 400 }
    );
  }

  const apiKey = process.env.LLM_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          "Penjelasan AI belum aktif karena LLM_API_KEY belum diatur di server.",
      },
      { status: 503 }
    );
  }

  const summary = parsedBody.data;
  const cacheKey = `explain:${JSON.stringify(summary)}`;
  const cached = weatherCache.get<{ explanation: string; modelUsed: string }>(
    cacheKey
  );
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "X-RateLimit-Remaining": String(rate.remaining) },
    });
  }

  try {
    const result = await callLlmProvider(apiKey, summary);
    const responsePayload = ExplainResponseSchema.parse({
      explanation: result.text,
      modelUsed: result.modelUsed,
    });

    weatherCache.set(cacheKey, responsePayload);

    return NextResponse.json(responsePayload, {
      headers: { "X-RateLimit-Remaining": String(rate.remaining) },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    let errorMessage =
      "Penjelasan AI sedang tidak tersedia saat ini. Data prakiraan cuaca tetap dapat Anda lihat.";

    if (msg === "UPSTREAM_STATUS_401" || msg === "UPSTREAM_STATUS_403") {
      errorMessage =
        "LLM_API_KEY ditolak oleh provider AI. Periksa kembali key di .env.local.";
    } else if (msg === "UPSTREAM_STATUS_429") {
      errorMessage =
        "Kuota atau saldo API LLM habis / terkena limit (HTTP 429). Cek Billing OpenAI atau gunakan key Gemini/Groq gratis.";
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 502 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { weatherCache } from "@/lib/cache";
import { OpenMeteoGeocodeResponseSchema, type GeocodeLocation } from "@/lib/schemas";

const QuerySchema = z.object({
  q: z.string().trim().min(2, "Masukkan minimal 2 karakter nama kota.").max(80),
});

export async function GET(request: NextRequest) {
  const qParam = request.nextUrl.searchParams.get("q") ?? "";
  const parsedQuery = QuerySchema.safeParse({ q: qParam });

  if (!parsedQuery.success) {
    return NextResponse.json(
      { error: parsedQuery.error.issues[0]?.message ?? "Query tidak valid." },
      { status: 400 }
    );
  }

  const query = parsedQuery.data.q;
  const cacheKey = `geocode:${query.toLowerCase()}`;
  const cached = weatherCache.get<GeocodeLocation[]>(cacheKey);

  if (cached) {
    return NextResponse.json({ results: cached, cached: true });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "5");
    url.searchParams.set("language", "id");

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "Layanan pencarian kota Open-Meteo sedang bermasalah." },
        { status: 502 }
      );
    }

    const json: unknown = await res.json();
    const validated = OpenMeteoGeocodeResponseSchema.safeParse(json);

    if (!validated.success) {
      return NextResponse.json(
        { error: "Format data lokasi dari Open-Meteo tidak valid." },
        { status: 502 }
      );
    }

    weatherCache.set(cacheKey, validated.data.results);

    return NextResponse.json({
      results: validated.data.results,
      cached: false,
    });
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      {
        error: isAbort
          ? "Pencarian kota melebihi batas waktu. Periksa koneksi internet Anda."
          : "Gagal menghubungi layanan pencarian kota.",
      },
      { status: 504 }
    );
  } finally {
    clearTimeout(timeout);
  }
}

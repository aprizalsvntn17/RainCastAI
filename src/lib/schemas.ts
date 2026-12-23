import { z } from "zod";

/**
 * Schema untuk item lokasi hasil Open-Meteo Geocoding API.
 */
export const GeocodeLocationSchema = z.object({
  id: z.number(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  country: z.string().optional().default(""),
  country_code: z.string().optional().default(""),
  admin1: z.string().optional().default(""),
  timezone: z.string().optional().default("auto"),
});

export const OpenMeteoGeocodeResponseSchema = z.object({
  results: z.array(GeocodeLocationSchema).optional().default([]),
});

export type GeocodeLocation = z.infer<typeof GeocodeLocationSchema>;

/**
 * Schema untuk respons mentah Open-Meteo Forecast API.
 */
export const OpenMeteoForecastResponseSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
  timezone_abbreviation: z.string().optional().default("WIB"),
  utc_offset_seconds: z.number().optional().default(0),
  hourly: z.object({
    time: z.array(z.string()),
    temperature_2m: z.array(z.number().nullable()),
    relative_humidity_2m: z.array(z.number().nullable()),
    precipitation_probability: z.array(z.number().nullable()),
    precipitation: z.array(z.number().nullable()),
    cloud_cover: z.array(z.number().nullable()),
    surface_pressure: z.array(z.number().nullable()),
    wind_speed_10m: z.array(z.number().nullable()),
  }),
  daily: z.object({
    time: z.array(z.string()),
    precipitation_sum: z.array(z.number().nullable()),
    precipitation_probability_max: z.array(z.number().nullable()),
    temperature_2m_max: z.array(z.number().nullable()),
    temperature_2m_min: z.array(z.number().nullable()),
  }),
});

export type OpenMeteoForecastRaw = z.infer<typeof OpenMeteoForecastResponseSchema>;

export const RainCategorySchema = z.enum([
  "Cerah",
  "Berawan",
  "Gerimis",
  "Hujan Sedang",
  "Hujan Lebat",
]);

export type RainCategory = z.infer<typeof RainCategorySchema>;

export interface HourlyPoint {
  time: string;
  hourLabel: string;
  temperature: number;
  humidity: number;
  precipitationProbability: number;
  precipitationMm: number;
  cloudCover: number;
  surfacePressure: number;
  windSpeed: number;
}

export interface DailyPoint {
  date: string;
  dayShort: string;
  dayFull: string;
  precipitationSum: number;
  precipitationProbabilityMax: number;
  tempMin: number;
  tempMax: number;
  category: RainCategory;
}

export interface WeatherFactorItem {
  key: "humidity" | "cloudCover" | "pressure" | "wind";
  label: string;
  statusLabel: string;
  valueDisplay: string;
  contributionPct: number;
  barPct: number;
}

export interface ProcessedForecast {
  location: {
    name: string;
    region: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  fetchedAt: string;
  cached: boolean;
  hourly24h: HourlyPoint[];
  daily7d: DailyPoint[];
  allHourly: HourlyPoint[];
}

/**
 * Payload ringkas yang dikirim ke /api/explain (BUKAN data mentah penuh).
 */
export const ExplainRequestSchema = z.object({
  locationName: z.string().min(1).max(120),
  dayLabel: z.string().min(1).max(60),
  category: RainCategorySchema,
  probabilityPct: z.number().min(0).max(100),
  precipitationMm: z.number().min(0).max(1000),
  tempMinC: z.number().min(-60).max(60),
  tempMaxC: z.number().min(-60).max(60),
  humidityPct: z.number().min(0).max(100),
  cloudCoverPct: z.number().min(0).max(100),
  pressureHpa: z.number().min(800).max(1100),
  windSpeedKmh: z.number().min(0).max(300),
  riskyWindow: z.string().min(1).max(100),
  riskyWindowProbabilityPct: z.number().min(0).max(100),
});

export type ExplainRequest = z.infer<typeof ExplainRequestSchema>;

export const ExplainResponseSchema = z.object({
  explanation: z.string().min(1),
  modelUsed: z.string().optional(),
});

export type ExplainResponse = z.infer<typeof ExplainResponseSchema>;

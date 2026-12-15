import { NextResponse } from "next/server";
import { IS_DEMO, DEMO_WEATHER } from "@/lib/demo";

// Source: Open-Meteo (free, no API key, NOAA-backed for US locations).
// More accurate for hyperlocal NYC than OpenWeatherMap's zip-to-station
// lookup, which was returning a reading several degrees off from
// observed conditions in Greenpoint.

// 30-min in-memory cache. Resets on cold-start; that's fine for a
// dashboard widget.
let cache: { data: WeatherResponse; timestamp: number } | null = null;
const TTL_MS = 30 * 60 * 1000;

// Default location: Greenpoint, Brooklyn (~McGuinness/Norman intersection).
const DEFAULT_LAT = 40.7295;
const DEFAULT_LON = -73.954;
const DEFAULT_LABEL = "Greenpoint";

export interface WeatherResponse {
  temp: number;
  tempHigh: number;
  tempLow: number;
  condition: string;
  icon: string;
  location: string;
  error?: string;
}

// WMO weather code → short condition string.
// Reference: https://open-meteo.com/en/docs (search "weather_code")
function conditionFromCode(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1) return "Mostly clear";
  if (code === 2) return "Partly cloudy";
  if (code === 3) return "Cloudy";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 65) return "Rain";
  if (code === 66 || code === 67) return "Freezing rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain showers";
  if (code === 85 || code === 86) return "Snow showers";
  if (code === 95) return "Thunderstorm";
  if (code === 96 || code === 99) return "Thunderstorm w/ hail";
  return "Clear";
}

export async function GET(request: Request) {
  if (IS_DEMO) return NextResponse.json(DEMO_WEATHER as WeatherResponse);
  const { searchParams } = new URL(request.url);
  const lat = parseFloat(searchParams.get("lat") || `${DEFAULT_LAT}`);
  const lon = parseFloat(searchParams.get("lon") || `${DEFAULT_LON}`);
  const displayName = searchParams.get("name") || DEFAULT_LABEL;
  const units = searchParams.get("units") || "imperial";
  const tempUnit = units === "metric" ? "celsius" : "fahrenheit";

  if (cache && Date.now() - cache.timestamp < TTL_MS) {
    return NextResponse.json(cache.data);
  }

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min` +
    `&temperature_unit=${tempUnit}` +
    `&timezone=auto&forecast_days=1`;

  try {
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error(`Open-Meteo returned ${res.status}`);
    const data = await res.json();

    const code: number = data?.current?.weather_code ?? 0;
    const response: WeatherResponse = {
      temp: Math.round(data?.current?.temperature_2m ?? 0),
      tempHigh: Math.round(data?.daily?.temperature_2m_max?.[0] ?? 0),
      tempLow: Math.round(data?.daily?.temperature_2m_min?.[0] ?? 0),
      condition: conditionFromCode(code),
      icon: String(code),
      location: displayName,
    };

    cache = { data: response, timestamp: Date.now() };
    return NextResponse.json(response);
  } catch (err) {
    return NextResponse.json(
      {
        temp: 0,
        tempHigh: 0,
        tempLow: 0,
        condition: "Unavailable",
        icon: "",
        location: displayName,
        error: err instanceof Error ? err.message : "Failed",
      } as WeatherResponse,
      { status: 200 }
    );
  }
}

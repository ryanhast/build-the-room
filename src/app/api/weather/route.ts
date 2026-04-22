import { NextResponse } from "next/server";

// Simple in-memory cache (resets on deploy). 30-min TTL.
let cache: { data: WeatherResponse; timestamp: number } | null = null;
const TTL_MS = 30 * 60 * 1000;

export interface WeatherResponse {
  temp: number;
  tempHigh: number;
  tempLow: number;
  condition: string;
  icon: string;
  location: string;
  error?: string;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const zip = searchParams.get("zip") || process.env.WEATHER_ZIP || "11222";
  const country = searchParams.get("country") || "us";
  const displayName = searchParams.get("name") || "Greenpoint";
  const units = searchParams.get("units") || "imperial";

  if (cache && Date.now() - cache.timestamp < TTL_MS) {
    return NextResponse.json(cache.data);
  }

  const apiKey = process.env.WEATHER_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      {
        temp: 0,
        tempHigh: 0,
        tempLow: 0,
        condition: "Weather unavailable",
        icon: "",
        location: displayName,
        error: "WEATHER_API_KEY not configured",
      } as WeatherResponse,
      { status: 200 }
    );
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?zip=${encodeURIComponent(
      `${zip},${country}`
    )}&appid=${apiKey}&units=${units}`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) throw new Error(`Weather API returned ${res.status}`);
    const data = await res.json();

    const response: WeatherResponse = {
      temp: Math.round(data.main.temp),
      tempHigh: Math.round(data.main.temp_max),
      tempLow: Math.round(data.main.temp_min),
      condition: data.weather?.[0]?.main || "Clear",
      icon: data.weather?.[0]?.icon || "",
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

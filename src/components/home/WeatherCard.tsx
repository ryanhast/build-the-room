"use client";

import { useEffect, useState } from "react";
import type { WeatherResponse } from "@/app/api/weather/route";

export default function WeatherCard() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);

  useEffect(() => {
    fetch("/api/weather")
      .then((r) => r.json())
      .then(setWeather)
      .catch(() => {});
  }, []);

  if (!weather) {
    return (
      <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-45 text-text mb-2">
          Weather
        </p>
        <p className="text-[14px] opacity-45 text-text">Loading...</p>
      </div>
    );
  }

  if (weather.error) {
    return (
      <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-45 text-text mb-2">
          Weather
        </p>
        <p className="text-[14px] opacity-60 text-text">Add WEATHER_API_KEY</p>
        <p className="text-[11px] opacity-30 text-text mt-1">openweathermap.org</p>
      </div>
    );
  }

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] opacity-45 text-text mb-3">
        Weather · {weather.location}
      </p>
      <p className="text-[44px] font-bold leading-none text-text" style={{ fontFamily: "var(--font-display)" }}>
        {weather.temp}°
      </p>
      <p className="text-[14px] opacity-70 text-text mt-1">{weather.condition}</p>
      <p className="text-[12px] opacity-40 text-text mt-0.5">
        H {weather.tempHigh}° · L {weather.tempLow}°
      </p>
    </div>
  );
}

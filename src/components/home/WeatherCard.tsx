"use client";

import { useEffect, useState } from "react";
import type { WeatherResponse } from "@/app/api/weather/route";
import { COLORS, TYPE } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

export default function WeatherCard() {
  const [weather, setWeather] = useState<WeatherResponse | null>(null);

  useEffect(() => {
    fetch("/api/weather")
      .then((r) => r.json())
      .then(setWeather)
      .catch(() => {});
  }, []);

  const wrapperStyle: React.CSSProperties = {
    padding: "24px 0",
    color: COLORS.blue,
  };

  if (!weather) {
    return (
      <div style={wrapperStyle}>
        <EditorialLabel>Weather</EditorialLabel>
        <p style={{ ...TYPE.body, margin: "8px 0 0" }}>Loading…</p>
      </div>
    );
  }

  if (weather.error) {
    return (
      <div style={wrapperStyle}>
        <EditorialLabel>Weather</EditorialLabel>
        <p style={{ ...TYPE.body, margin: "8px 0 0" }}>Add WEATHER_API_KEY</p>
        <p style={{ ...TYPE.caption, margin: "4px 0 0" }}>openweathermap.org</p>
      </div>
    );
  }

  return (
    <div style={wrapperStyle}>
      <EditorialLabel>Weather · {weather.location}</EditorialLabel>
      <p
        style={{
          ...TYPE.display,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          margin: "12px 0 0",
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {weather.temp}°
      </p>
      <p style={{ ...TYPE.emphasis, lineHeight: 1.3, margin: "8px 0 0" }}>
        {weather.condition}
      </p>
      <p style={{ ...TYPE.caption, lineHeight: 1.3, margin: "4px 0 0" }}>
        H {weather.tempHigh}° · L {weather.tempLow}°
      </p>
    </div>
  );
}

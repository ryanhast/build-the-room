"use client";

import { COLORS, RAMP } from "@/lib/type-scale";

export interface CalendarPreviewValue {
  enabled: boolean;
  localIso: string; // for datetime-local input value (YYYY-MM-DDTHH:mm)
  allDay: boolean;
}

interface Props {
  value: CalendarPreviewValue;
  onChange: (v: CalendarPreviewValue) => void;
}

function formatHuman(localIso: string, allDay: boolean): string {
  const d = new Date(localIso);
  if (Number.isNaN(d.getTime())) return "";
  const dateFmt = new Intl.DateTimeFormat(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(d);
  if (allDay) return dateFmt;
  const timeFmt = new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
  return `${dateFmt}, ${timeFmt}`;
}

export default function CalendarPreview({ value, onChange }: Props) {
  const dateOnly = value.localIso.slice(0, 10);

  return (
    <div
      style={{
        marginTop: 10,
        padding: 12,
        border: `1px solid ${COLORS.blue}`,
        background: COLORS.bg,
      }}
    >
      <label
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          cursor: "pointer",
          fontSize: RAMP.caption,
          color: COLORS.blue,
        }}
      >
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={(e) => onChange({ ...value, enabled: e.target.checked })}
          style={{ accentColor: COLORS.blue }}
        />
        <span>
          Add to calendar: <strong>{formatHuman(value.localIso, value.allDay)}</strong>
        </span>
      </label>

      {value.enabled && (
        <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              fontSize: RAMP.caption,
              color: COLORS.blue,
            }}
          >
            <input
              type="checkbox"
              checked={value.allDay}
              onChange={(e) => {
                const nextAllDay = e.target.checked;
                // When flipping to all-day, zero the time portion; the input still stores localIso.
                const nextIso = nextAllDay
                  ? `${dateOnly}T00:00`
                  : `${dateOnly}T09:00`;
                onChange({ ...value, allDay: nextAllDay, localIso: nextIso });
              }}
              style={{ accentColor: COLORS.blue }}
            />
            All day
          </label>

          {value.allDay ? (
            <input
              type="date"
              value={dateOnly}
              onChange={(e) =>
                onChange({ ...value, localIso: `${e.target.value}T00:00` })
              }
              style={{
                padding: "8px 10px",
                fontSize: RAMP.body,
                border: `1px solid ${COLORS.blue}`,
                background: COLORS.bg,
                color: COLORS.blue,
                width: "100%",
              }}
            />
          ) : (
            <input
              type="datetime-local"
              value={value.localIso}
              onChange={(e) => onChange({ ...value, localIso: e.target.value })}
              style={{
                padding: "8px 10px",
                fontSize: RAMP.body,
                border: `1px solid ${COLORS.blue}`,
                background: COLORS.bg,
                color: COLORS.blue,
                width: "100%",
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}

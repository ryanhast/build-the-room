import * as chrono from "chrono-node";

export interface ParsedDatetime {
  /** Local ISO (no timezone suffix) suitable for a datetime-local input. */
  localIso: string;
  /** All-day if only a date (no time) was detected. */
  allDay: boolean;
  /** Source of the parse, for debugging. */
  source: "chrono" | "llm";
}

const DATE_HINT_RE =
  /\b(today|tomorrow|tonight|tmrw|next|this|mon|tues|wed|thur|fri|sat|sun|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{1,2}(:|am|pm)|\d{1,2}[\/\-]\d{1,2})\b/i;

/** Pad a number to 2 digits. */
function p2(n: number): string {
  return n.toString().padStart(2, "0");
}

export function toLocalInputString(d: Date, includeTime: boolean): string {
  const base = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  if (!includeTime) return `${base}T00:00`;
  return `${base}T${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

export function parseWithChrono(text: string, ref: Date = new Date()): ParsedDatetime | null {
  const results = chrono.parse(text, ref, { forwardDate: true });
  if (results.length === 0) return null;

  const first = results[0];
  const start = first.start;
  const hasTime = start.isCertain("hour") || start.isCertain("minute");
  const date = start.date();
  const allDay = !hasTime;
  return {
    localIso: toLocalInputString(date, hasTime),
    allDay,
    source: "chrono",
  };
}

export function textHasDateHint(text: string): boolean {
  return DATE_HINT_RE.test(text);
}

export async function parseWithFallback(
  text: string,
  ref: Date = new Date()
): Promise<ParsedDatetime | null> {
  const fromChrono = parseWithChrono(text, ref);
  if (fromChrono) return fromChrono;
  if (!textHasDateHint(text)) return null;

  try {
    const res = await fetch("/api/parse-datetime", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, nowIso: ref.toISOString() }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { iso_datetime: string | null; all_day?: boolean };
    if (!data.iso_datetime) return null;
    const d = new Date(data.iso_datetime);
    if (Number.isNaN(d.getTime())) return null;
    return {
      localIso: toLocalInputString(d, !data.all_day),
      allDay: !!data.all_day,
      source: "llm",
    };
  } catch {
    return null;
  }
}

export function localIsoToUtcIso(localIso: string): string {
  // Treat localIso as local wall-clock and convert to a UTC ISO string.
  const d = new Date(localIso);
  return d.toISOString();
}

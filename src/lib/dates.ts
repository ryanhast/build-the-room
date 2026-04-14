// ISO 8601 week calculations, Monday start. No external dependencies.

export function getISOWeekNumber(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export function getISOWeekYear(date: Date): number {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  return d.getUTCFullYear();
}

export function getWeekStart(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return formatDateISO(monday);
}

export function getQuarter(date: Date): number {
  return Math.floor(date.getMonth() / 3) + 1;
}

export function getMonth(date: Date): number {
  return date.getMonth() + 1;
}

export function isSunday(date: Date): boolean {
  return date.getDay() === 0;
}

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatDateHuman(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function computeStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort().reverse();
  const today = formatDateISO(new Date());
  const yesterday = formatDateISO(
    new Date(Date.now() - 86400000)
  );

  if (sorted[0] !== today && sorted[0] !== yesterday) return 0;

  let streak = 0;
  let expected = new Date(sorted[0] + "T00:00:00");

  for (const dateStr of sorted) {
    const d = new Date(dateStr + "T00:00:00");
    if (d.getTime() === expected.getTime()) {
      streak++;
      expected = new Date(expected.getTime() - 86400000);
    } else {
      break;
    }
  }
  return streak;
}

export function getDateFields(date: Date) {
  return {
    entry_date: formatDateISO(date),
    week_year: getISOWeekNumber(date),
    week_start: getWeekStart(date),
    month: getMonth(date),
    quarter: getQuarter(date),
    year: date.getFullYear(),
  };
}

export function daysUntil(dateStr: string): number {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export function getQuarterDates(date: Date): {
  start_date: string;
  end_date: string;
} {
  const q = getQuarter(date);
  const y = date.getFullYear();
  const startMonth = (q - 1) * 3;
  const endMonth = startMonth + 2;
  const start = new Date(y, startMonth, 1);
  const end = new Date(y, endMonth + 1, 0);
  return {
    start_date: formatDateISO(start),
    end_date: formatDateISO(end),
  };
}

// Monday–Sunday week range containing the given date
export function getWeekRange(date: Date): { start: string; end: string } {
  const d = new Date(date);
  const day = d.getDay();
  const diffToMonday = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d);
  monday.setDate(diffToMonday);
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { start: formatDateISO(monday), end: formatDateISO(sunday) };
}

export type ReportPeriod = "week" | "month" | "quarter" | "all";

export function getPeriodRange(period: ReportPeriod, now = new Date()): { start: string | null; end: string } {
  const end = formatDateISO(now);
  if (period === "week") {
    return { start: getWeekRange(now).start, end };
  }
  if (period === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: formatDateISO(start), end };
  }
  if (period === "quarter") {
    return { start: getQuarterDates(now).start_date, end };
  }
  return { start: null, end };
}

export function getPeriodLabel(period: ReportPeriod, now = new Date()): string {
  if (period === "week") {
    const weekNum = getISOWeekNumber(now);
    const year = getISOWeekYear(now);
    return `${year}-W${String(weekNum).padStart(2, "0")}`;
  }
  if (period === "month") {
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }
  if (period === "quarter") {
    return `${now.getFullYear()}-Q${getQuarter(now)}`;
  }
  return "All time";
}

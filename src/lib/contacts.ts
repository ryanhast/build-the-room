import { formatDateISO } from "./dates";
import type { ReminderFrequency } from "./types";

export type ContactStatus = "overdue" | "due_soon" | "good";

export const STATUS_COLORS: Record<ContactStatus, string> = {
  overdue: "#E85D3A",
  due_soon: "#FFE500",
  good: "#4CAF50",
};

export const FREQ_LABELS: Record<ReminderFrequency, string> = {
  "2_weeks": "Every 2 weeks",
  monthly: "Monthly",
  quarterly: "Quarterly",
};

export function getNextReachOut(fromDate: string, freq: ReminderFrequency): string {
  const d = new Date(fromDate + "T00:00:00");
  switch (freq) {
    case "2_weeks":
      d.setDate(d.getDate() + 14);
      break;
    case "monthly":
      d.setMonth(d.getMonth() + 1);
      break;
    case "quarterly":
      d.setMonth(d.getMonth() + 3);
      break;
  }
  return formatDateISO(d);
}

export function getStatus(nextReachOut: string | null): ContactStatus {
  if (!nextReachOut) return "good";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(nextReachOut + "T00:00:00");
  const diffDays = Math.ceil((target.getTime() - today.getTime()) / 86400000);
  if (diffDays < 0) return "overdue";
  if (diffDays <= 3) return "due_soon";
  return "good";
}

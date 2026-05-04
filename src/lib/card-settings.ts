import type { Goal, CardModule, CardSettings } from "./types";

export type SettingFieldType = "number" | "text";

export interface SettingField {
  key: string;
  type: SettingFieldType;
  label: string;
  default: number | string;
  min?: number;
  max?: number;
}

// Field config per card. Cards not listed have no configurable settings.
//
// daily_proof intentionally has no target — it's a capture log for work
// done outside the task list, not a goal-tracked metric. The streak is
// informational, not a quota.
export const SETTINGS_CONFIG: Partial<Record<CardModule, SettingField[]>> = {
  fear_log: [
    { key: "weekly_target", type: "number", label: "Fears faced per week", default: 0, min: 0, max: 10 },
  ],
  jobs: [
    { key: "target", type: "number", label: "Application target", default: 15, min: 1, max: 200 },
  ],
  networking: [
    { key: "weekly_target", type: "number", label: "Moments per week", default: 3, min: 1, max: 20 },
  ],
  events: [
    { key: "attendance_target", type: "number", label: "Target attendance", default: 25, min: 1, max: 500 },
    { key: "organic_target", type: "number", label: "Target % organic", default: 40, min: 0, max: 100 },
  ],
};

export function hasSettings(cardId: CardModule): boolean {
  return !!SETTINGS_CONFIG[cardId] && SETTINGS_CONFIG[cardId]!.length > 0;
}

export function getSetting<T = number>(
  goal: Goal,
  cardId: CardModule,
  key: string,
  defaultValue: T
): T {
  const settings = goal.card_settings || {};
  const cardSettings = settings[cardId];
  if (!cardSettings || typeof cardSettings !== "object") return defaultValue;
  const value = (cardSettings as Record<string, unknown>)[key];
  return value !== undefined && value !== null ? (value as T) : defaultValue;
}

export function mergeSettings(
  current: CardSettings | undefined,
  cardId: CardModule,
  patch: Record<string, unknown>
): CardSettings {
  const base = current || {};
  const existing = (base[cardId] as Record<string, unknown>) || {};
  return {
    ...base,
    [cardId]: { ...existing, ...patch },
  };
}

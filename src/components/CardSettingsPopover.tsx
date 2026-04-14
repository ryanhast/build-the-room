"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SETTINGS_CONFIG, getSetting, mergeSettings } from "@/lib/card-settings";
import type { CardModule, Goal, CardSettings } from "@/lib/types";

interface CardSettingsPopoverProps {
  isOpen: boolean;
  cardId: CardModule | null;
  goal: Goal;
  onClose: () => void;
  onSave: (updated: CardSettings) => void;
}

const CARD_LABELS: Record<string, string> = {
  daily_proof: "Daily Proof",
  fear_log: "Fear Log",
  jobs: "Jobs",
  networking: "Networking",
  events: "Events",
};

export default function CardSettingsPopover({
  isOpen,
  cardId,
  goal,
  onClose,
  onSave,
}: CardSettingsPopoverProps) {
  const [values, setValues] = useState<Record<string, number | string>>({});

  useEffect(() => {
    if (!cardId) return;
    const fields = SETTINGS_CONFIG[cardId] || [];
    const initial: Record<string, number | string> = {};
    for (const f of fields) {
      initial[f.key] = getSetting(goal, cardId, f.key, f.default);
    }
    setValues(initial);
  }, [cardId, goal]);

  if (!cardId) return null;

  const fields = SETTINGS_CONFIG[cardId] || [];
  const label = CARD_LABELS[cardId] || cardId;

  function handleSave() {
    if (!cardId) return;
    const patch: Record<string, unknown> = {};
    for (const f of fields) {
      const v = values[f.key];
      if (f.type === "number") {
        const num = typeof v === "number" ? v : parseFloat(String(v));
        if (!isNaN(num)) patch[f.key] = num;
      } else {
        patch[f.key] = v;
      }
    }
    const merged = mergeSettings(goal.card_settings, cardId, patch);
    onSave(merged);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/60 dark-form"
          />
          <motion.div
            initial={{ opacity: 0, y: "100%" }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[#1a1a1a] rounded-t-[22px] px-5 pt-6 pb-[env(safe-area-inset-bottom)] dark-form"
          >
            <div className="max-w-[640px] mx-auto pb-8">
              <div className="flex items-center justify-between mb-6">
                <h3
                  className="text-[18px] font-bold text-text"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {label} settings
                </h3>
                <button
                  onClick={onClose}
                  className="w-9 h-9 flex items-center justify-center rounded-full bg-white/8"
                >
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="3" x2="13" y2="13" />
                    <line x1="13" y1="3" x2="3" y2="13" />
                  </svg>
                </button>
              </div>

              {fields.map((field) => (
                <div key={field.key} className="mb-4">
                  <label className="text-[12px] opacity-55 block mb-2 text-text">
                    {field.label}
                  </label>
                  {field.type === "number" ? (
                    <input
                      type="number"
                      value={values[field.key] ?? ""}
                      min={field.min}
                      max={field.max}
                      onChange={(e) =>
                        setValues((v) => ({
                          ...v,
                          [field.key]: e.target.value === "" ? "" : parseFloat(e.target.value),
                        }))
                      }
                      className="w-full px-4 py-3 text-[15px] text-text"
                    />
                  ) : (
                    <input
                      type="text"
                      value={String(values[field.key] ?? "")}
                      onChange={(e) =>
                        setValues((v) => ({ ...v, [field.key]: e.target.value }))
                      }
                      className="w-full px-4 py-3 text-[15px] text-text"
                    />
                  )}
                </div>
              ))}

              <button
                onClick={handleSave}
                className="w-full mt-4 py-3 text-[15px] font-bold rounded-[14px] transition-opacity duration-150"
                style={{ backgroundColor: goal.color, color: "#1a1a1a" }}
              >
                Save
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

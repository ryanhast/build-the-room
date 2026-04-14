"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase";
import type { Goal, CardModule } from "@/lib/types";

const CARD_OPTIONS: {
  id: CardModule;
  label: string;
  description: string;
  defaultOn: boolean;
}[] = [
  {
    id: "daily_proof",
    label: "Daily Proof",
    description: "Log one thing per day. Build evidence.",
    defaultOn: true,
  },
  {
    id: "fear_log",
    label: "Fear Log",
    description: "Track what scares you. Mark it survived.",
    defaultOn: true,
  },
  {
    id: "tasks",
    label: "Tasks",
    description: "Backlog of to-dos. Completing auto-logs as daily proof.",
    defaultOn: true,
  },
  {
    id: "networking",
    label: "Network",
    description: "Contacts + weekly networking moments. Tracks touchpoints and reach-out cadence.",
    defaultOn: true,
  },
  {
    id: "jobs",
    label: "Jobs",
    description: "Track applications and interview pipeline.",
    defaultOn: false,
  },
  {
    id: "events",
    label: "Events",
    description: "Track events, attendance, and organic reach.",
    defaultOn: false,
  },
  {
    id: "milestones",
    label: "Milestones",
    description: "Checklist of key dates and deliverables.",
    defaultOn: false,
  },
];

const COLOR_OPTIONS = [
  "#FFE500",
  "#E85D3A",
  "#C8C84B",
  "#C5E8D5",
  "#B8D4E8",
  "#E8C5D8",
  "#D4C5E2",
  "#E8DCCC",
];

interface GoalCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (goal: Goal) => void;
  userId: string;
}

export default function GoalCreator({
  isOpen,
  onClose,
  onCreated,
  userId,
}: GoalCreatorProps) {
  const [title, setTitle] = useState("");
  const [shortName, setShortName] = useState("");
  const [measurement, setMeasurement] = useState("");
  const [deadline, setDeadline] = useState("");
  const [color, setColor] = useState("#FFE500");
  const [enabledCards, setEnabledCards] = useState<CardModule[]>(
    CARD_OPTIONS.filter((c) => c.defaultOn).map((c) => c.id)
  );
  const [saving, setSaving] = useState(false);
  const supabase = createClient();

  function toggleCard(id: CardModule) {
    setEnabledCards((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  }

  async function create() {
    if (!title.trim()) return;
    setSaving(true);

    const { data, error } = await supabase
      .from("goals")
      .insert({
        user_id: userId,
        title: title.trim(),
        short_name: shortName.trim() || null,
        measurement: measurement.trim() || null,
        deadline: deadline || null,
        color,
        enabled_cards: enabledCards,
      })
      .select()
      .single();

    setSaving(false);

    if (!error && data) {
      setTitle("");
      setShortName("");
      setMeasurement("");
      setDeadline("");
      setColor("#FFE500");
      setEnabledCards(CARD_OPTIONS.filter((c) => c.defaultOn).map((c) => c.id));
      onCreated(data);
      onClose();
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-[#000000]"
        >
          <div className="max-w-[640px] mx-auto px-5 pb-12 dark-form">
            {/* Header */}
            <div className="flex items-center justify-between pt-6 pb-6 sticky top-0 z-10 bg-[#000000]">
              <h2
                className="text-xl font-bold text-text"
                style={{ fontFamily: "var(--font-display)" }}
              >
                New Goal
              </h2>
              <button
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-full bg-white/8"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <line x1="3" y1="3" x2="13" y2="13" />
                  <line x1="13" y1="3" x2="3" y2="13" />
                </svg>
              </button>
            </div>

            {/* Step 1: Define the goal */}
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-4">
                Define your goal
              </p>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What are you building toward?"
                className="w-full px-4 py-3 text-[16px] mb-3"
                autoFocus
              />
              <input
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Short name for tab (e.g. Career, Donkey)"
                className="w-full px-4 py-3 text-[14px] mb-3"
                maxLength={20}
              />
              <textarea
                value={measurement}
                onChange={(e) => setMeasurement(e.target.value)}
                placeholder="How will you measure it? (optional)"
                className="w-full px-4 py-3 text-[15px] min-h-[100px] resize-none mb-3"
              />
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-4 py-3 text-[15px]"
                placeholder="Deadline (optional)"
              />
            </div>

            {/* Color picker */}
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-4">
                Color
              </p>
              <div className="flex gap-3">
                {COLOR_OPTIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-10 h-10 rounded-full transition-transform duration-150 ${
                      color === c ? "scale-125 ring-2 ring-white ring-offset-2 ring-offset-black" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Step 2: Choose cards */}
            <div className="mb-8">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-dim mb-4">
                Choose your cards
              </p>
              <div className="space-y-2">
                {CARD_OPTIONS.map((card) => {
                  const isOn = enabledCards.includes(card.id);
                  return (
                    <button
                      key={card.id}
                      onClick={() => toggleCard(card.id)}
                      className={`w-full flex items-center gap-3 p-4 rounded-[14px] text-left transition-colors duration-150 ${
                        isOn
                          ? "bg-white/12"
                          : "bg-white/4 opacity-50"
                      }`}
                    >
                      <div
                        className={`w-5 h-5 rounded-[4px] border-2 flex-shrink-0 transition-all duration-150 ${
                          isOn
                            ? "bg-white border-white"
                            : "border-white/30"
                        }`}
                      />
                      <div>
                        <p className="text-[15px] font-medium text-text">
                          {card.label}
                        </p>
                        <p className="text-[12px] text-dim">
                          {card.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-dim mt-3">
                Weekly Review always appears regardless.
              </p>
            </div>

            {/* Preview + Create */}
            <div
              className="bento-card mb-4"
              style={{ backgroundColor: color, color: "#1a1a1a" }}
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] opacity-50 mb-2">
                Preview
              </p>
              <p
                className="text-[20px] font-bold leading-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {title || "Your goal title"}
              </p>
              {measurement && (
                <p className="text-[14px] opacity-60 mt-2 line-clamp-2">
                  {measurement}
                </p>
              )}
            </div>

            <button
              onClick={create}
              disabled={!title.trim() || saving}
              className="w-full py-4 text-[16px] font-bold rounded-[14px] transition-all duration-150 disabled:opacity-30"
              style={{ backgroundColor: color, color: "#1a1a1a" }}
            >
              {saving ? "Creating..." : "Create Goal"}
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

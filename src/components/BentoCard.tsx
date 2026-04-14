"use client";

import { motion } from "framer-motion";

export type CardVariant =
  | "compass"
  | "bet"
  | "weekly"
  | "daily"
  | "fear"
  | "review"
  | "metrics"
  | "job"
  | "network"
  | "followup";

const CARD_COLORS: Record<CardVariant, { bg: string; text: string; pillBg: string }> = {
  compass: { bg: "#D4C5E2", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  bet: { bg: "#FFE500", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  weekly: { bg: "#C8C84B", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  daily: { bg: "#C5E8D5", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  fear: { bg: "#E85D3A", text: "#FFFFFF", pillBg: "rgba(255,255,255,0.15)" },
  review: { bg: "#E8E4DC", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  metrics: { bg: "#FFFFFF", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.06)" },
  job: { bg: "#A8D8EA", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  network: { bg: "#FFD6A5", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
  followup: { bg: "#FDCFE8", text: "#1a1a1a", pillBg: "rgba(0,0,0,0.08)" },
};

export function getCardColors(variant: CardVariant) {
  return CARD_COLORS[variant];
}

interface BentoCardProps {
  variant: CardVariant;
  span?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
  index?: number;
}

export default function BentoCard({
  variant,
  span = 1,
  rowSpan = 1,
  onClick,
  children,
  className = "",
  index = 0,
}: BentoCardProps) {
  const colors = CARD_COLORS[variant];

  const spanClass =
    span === 2
      ? "md:col-span-2"
      : span === 3
        ? "md:col-span-3"
        : "";

  const rowSpanClass = rowSpan === 2 ? "md:row-span-2" : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.05, ease: "easeOut" }}
      onClick={onClick}
      className={`bento-card ${spanClass} ${rowSpanClass} ${onClick ? "cursor-pointer active:scale-[0.98]" : ""} transition-transform duration-150 ${className}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.text,
      }}
    >
      {children}
    </motion.div>
  );
}

export function Pill({
  children,
  variant,
  className = "",
}: {
  children: React.ReactNode;
  variant: CardVariant;
  className?: string;
}) {
  const colors = CARD_COLORS[variant];
  return (
    <span
      className={`label-pill ${className}`}
      style={{ backgroundColor: colors.pillBg }}
    >
      {children}
    </span>
  );
}

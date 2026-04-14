"use client";

import { motion } from "framer-motion";
import GearButton from "./GearButton";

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

const CARD_COLORS: Record<
  CardVariant,
  { bg: string; text: string; pillBg: string; labelColor: string }
> = {
  compass: {
    bg: "#D4C5E2",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#7B6B8A",
  },
  bet: {
    bg: "#FFE500",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#8C7D00",
  },
  weekly: {
    bg: "#C8C84B",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#5C5C1A",
  },
  daily: {
    bg: "#C5E8D5",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#3D6B4F",
  },
  fear: {
    bg: "#E85D3A",
    text: "#FFFFFF",
    pillBg: "rgba(255,255,255,0.15)",
    labelColor: "rgba(255,255,255,0.65)",
  },
  review: {
    bg: "#E8E4DC",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.06)",
    labelColor: "#7A7568",
  },
  metrics: {
    bg: "#FFFFFF",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.05)",
    labelColor: "#888888",
  },
  job: {
    bg: "#B8D4E8",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#4A6B80",
  },
  network: {
    bg: "#E8DCCC",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#7A6B55",
  },
  followup: {
    bg: "#E8C5D8",
    text: "#1a1a1a",
    pillBg: "rgba(0,0,0,0.07)",
    labelColor: "#7A4D68",
  },
};

export function getCardColors(variant: CardVariant) {
  return CARD_COLORS[variant];
}

interface BentoCardProps {
  variant: CardVariant;
  span?: 1 | 2 | 3;
  rowSpan?: 1 | 2;
  onClick?: () => void;
  onSettings?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  className?: string;
  index?: number;
  muted?: boolean;
  overrideBg?: string;
  "style-override"?: string; // alias
}

export default function BentoCard({
  variant,
  span = 1,
  rowSpan = 1,
  onClick,
  onSettings,
  children,
  className = "",
  index = 0,
  muted = false,
  overrideBg,
  "style-override": styleOverride,
}: BentoCardProps) {
  const colors = CARD_COLORS[variant];
  const bgColor = overrideBg || styleOverride || colors.bg;

  const spanClass =
    span === 2
      ? "md:col-span-2"
      : span === 3
        ? "md:col-span-3"
        : "";

  const rowSpanClass = rowSpan === 2 ? "md:row-span-2" : "";

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: "easeOut" }}
      onClick={onClick}
      className={`bento-card relative ${spanClass} ${rowSpanClass} ${onClick ? "cursor-pointer active:scale-[0.97]" : ""} transition-transform duration-150 ${muted ? "opacity-45" : ""} ${className}`}
      style={{
        backgroundColor: bgColor,
        color: colors.text,
      }}
    >
      {onSettings && <GearButton onClick={onSettings} color={colors.labelColor} />}
      {children}
    </motion.div>
  );
}

export function CardLabel({
  children,
  variant,
}: {
  children: React.ReactNode;
  variant: CardVariant;
}) {
  const colors = CARD_COLORS[variant];
  return (
    <div className="card-label" style={{ color: colors.labelColor }}>
      {children}
    </div>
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

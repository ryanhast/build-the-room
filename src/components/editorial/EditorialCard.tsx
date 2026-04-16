"use client";

import { motion } from "framer-motion";
import { COLORS } from "@/lib/type-scale";

interface EditorialCardProps {
  onClick?: () => void;
  onSettings?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  className?: string;
  index?: number;
  muted?: boolean;
  /**
   * Optional left-edge accent rule. Used to carry a goal's color onto
   * cards that belong to that goal — a 2px tall strip between the left
   * edge and the content, nothing else. If omitted, no accent is drawn.
   */
  accentColor?: string;
  /**
   * Draw a thin blue rule above this card. Most of the time the parent
   * grid handles dividers, but set this when a card lives outside a
   * ruled list and needs its own separator.
   */
  topRule?: boolean;
  /**
   * Parent grid layout can set spans; EditorialCard doesn't impose a
   * grid system of its own (unlike the old bento). Pass a class if you
   * want col-span utilities.
   */
  spanClass?: string;
}

export default function EditorialCard({
  onClick,
  onSettings,
  children,
  className = "",
  index = 0,
  muted = false,
  accentColor,
  topRule = false,
  spanClass = "",
}: EditorialCardProps) {
  const interactive = Boolean(onClick);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05, ease: "easeOut" }}
      onClick={onClick}
      className={`relative ${spanClass} ${interactive ? "cursor-pointer active:scale-[0.98]" : ""} transition-transform duration-150 ${muted ? "opacity-45" : ""} ${className}`}
      style={{
        padding: "28px 4px",
        borderTop: topRule ? `1px solid ${COLORS.blue}` : undefined,
      }}
    >
      {accentColor && (
        <span
          aria-hidden
          className="absolute left-0 top-[32px] bottom-[32px]"
          style={{
            width: 2,
            backgroundColor: accentColor,
          }}
        />
      )}
      {onSettings && <SettingsButton onClick={onSettings} />}
      <div style={{ paddingLeft: accentColor ? 16 : 0 }}>{children}</div>
    </motion.div>
  );
}

function SettingsButton({ onClick }: { onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      aria-label="Card settings"
      className="absolute top-4 right-0 w-8 h-8 flex items-center justify-center transition-opacity hover:opacity-100 opacity-60"
      style={{ color: COLORS.blue }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
  );
}

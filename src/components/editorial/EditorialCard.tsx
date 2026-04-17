"use client";

import { motion } from "framer-motion";
import { COLORS } from "@/lib/type-scale";

interface EditorialCardProps {
  onClick?: () => void;
  onSettings?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  className?: string;
  index?: number;
  /**
   * Draw a thin blue rule above this card. Most of the time the parent
   * grid handles dividers, but set this when a card lives outside a
   * ruled list and needs its own separator.
   */
  topRule?: boolean;
  /**
   * Parent grid layout can set spans; EditorialCard doesn't impose a
   * grid system of its own. Pass a class if you want col-span utilities.
   */
  spanClass?: string;
}

export default function EditorialCard({
  onClick,
  onSettings,
  children,
  className = "",
  index = 0,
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
      className={`relative ${spanClass} ${interactive ? "cursor-pointer active:scale-[0.98]" : ""} transition-transform duration-150 ${className}`}
      style={{
        padding: "28px 4px",
        borderTop: topRule ? `1px solid ${COLORS.blue}` : undefined,
      }}
    >
      {onSettings && <SettingsButton onClick={onSettings} />}
      {children}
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
      className="absolute top-4 right-0 w-8 h-8 flex items-center justify-center"
      style={{ color: COLORS.blue, background: "transparent", border: "none", cursor: "pointer" }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    </button>
  );
}

"use client";

import { motion, AnimatePresence } from "framer-motion";
import { getCardColors, type CardVariant } from "./BentoCard";

interface CardDetailProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  variant: CardVariant;
  children: React.ReactNode;
  overrideBg?: string;
}

function getTextColorForBg(hex: string): { text: string; closeBg: string } {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.6
    ? { text: "#1a1a1a", closeBg: "rgba(0,0,0,0.08)" }
    : { text: "#FFFFFF", closeBg: "rgba(255,255,255,0.15)" };
}

export default function CardDetail({
  isOpen,
  onClose,
  title,
  variant,
  children,
  overrideBg,
}: CardDetailProps) {
  const colors = getCardColors(variant);
  const headerBg = overrideBg || colors.bg;
  const computed = overrideBg ? getTextColorForBg(overrideBg) : null;
  const headerText = computed ? computed.text : colors.text;
  const closeBg = computed
    ? computed.closeBg
    : variant === "fear"
      ? "rgba(255,255,255,0.15)"
      : "rgba(0,0,0,0.08)";
  const isDarkOverride = overrideBg === "#000000";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-canvas"
          style={{ backgroundColor: "#000000" }}
        >
          {/* Colored header band */}
          {!isDarkOverride && (
            <div
              className="sticky top-0 z-10"
              style={{ backgroundColor: headerBg, color: headerText }}
            >
              <div className="max-w-[640px] mx-auto px-5 pt-6 pb-5 flex items-center justify-between">
                <h2
                  className="text-[22px] font-bold"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {title}
                </h2>
                <button
                  onClick={onClose}
                  className="w-10 h-10 flex items-center justify-center rounded-full transition-colors duration-150"
                  style={{ backgroundColor: closeBg }}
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
            </div>
          )}

          {/* Dark override (Reports): simpler header with text only */}
          {isDarkOverride && (
            <div className="sticky top-0 z-10 bg-black">
              <div className="max-w-[640px] mx-auto px-5 pt-6 pb-5 flex items-center justify-between">
                <h2
                  className="text-[22px] font-bold text-text"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {title}
                </h2>
                <button
                  onClick={onClose}
                  className="w-10 h-10 flex items-center justify-center rounded-full bg-white/10 text-text"
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="3" y1="3" x2="13" y2="13" />
                    <line x1="13" y1="3" x2="3" y2="13" />
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Dark content area */}
          <div className="max-w-[640px] mx-auto px-5 pt-6 pb-12 text-text detail-content">
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

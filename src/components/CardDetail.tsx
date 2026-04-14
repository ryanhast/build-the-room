"use client";

import { motion, AnimatePresence } from "framer-motion";
import { getCardColors, type CardVariant } from "./BentoCard";

interface CardDetailProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  variant: CardVariant;
  children: React.ReactNode;
}

export default function CardDetail({
  isOpen,
  onClose,
  title,
  variant,
  children,
}: CardDetailProps) {
  const colors = getCardColors(variant);
  const isFear = variant === "fear";

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="fixed inset-0 z-50 overflow-y-auto"
          style={{
            backgroundColor: colors.bg,
            color: colors.text,
          }}
        >
          <div className="max-w-[640px] mx-auto px-5 pb-12">
            {/* Header */}
            <div className="flex items-center justify-between pt-6 pb-6 sticky top-0 z-10" style={{ backgroundColor: colors.bg }}>
              <h2 className="font-display text-xl font-bold">{title}</h2>
              <button
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-full transition-colors duration-150"
                style={{
                  backgroundColor: isFear
                    ? "rgba(255,255,255,0.15)"
                    : "rgba(0,0,0,0.08)",
                }}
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

            {/* Content */}
            <div>{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

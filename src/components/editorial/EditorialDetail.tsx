"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COLORS, RAMP } from "@/lib/type-scale";

interface EditorialDetailProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Optional left-edge accent (goal color). */
  accentColor?: string;
}

/**
 * Full-canvas white overlay for detail views. Enters as a spring from the
 * bottom, exits the same way. Header has a thin blue rule below it and a
 * close button on the right. Escape closes. Focus is restored to the
 * previously-active element on close.
 */
export default function EditorialDetail({
  isOpen,
  onClose,
  title,
  children,
  accentColor,
}: EditorialDetailProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  // Focus management: when opening, remember where focus was and move it
  // into the overlay. On close, restore. Escape closes.
  useEffect(() => {
    if (!isOpen) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;
    // Defer focus to the close button so tab order starts at a predictable spot.
    requestAnimationFrame(() => closeBtnRef.current?.focus());

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: "100%" }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: "100%" }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="editorial-canvas fixed inset-0 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div className="max-w-[880px] mx-auto px-6 pb-16">
            {/* Sticky header with thin blue rule underneath */}
            <div
              className="sticky top-0 z-10 flex items-center justify-between pt-6 pb-4"
              style={{
                backgroundColor: COLORS.bg,
                borderBottom: `1px solid ${COLORS.blue}`,
              }}
            >
              <div className="flex items-center" style={{ gap: 12 }}>
                {accentColor && (
                  <span
                    aria-hidden
                    style={{ width: 2, height: RAMP.lg, backgroundColor: accentColor }}
                  />
                )}
                <h2 style={{ fontSize: RAMP.lg, fontWeight: 700, letterSpacing: "-0.01em", margin: 0 }}>
                  {title}
                </h2>
              </div>
              <button
                ref={closeBtnRef}
                onClick={onClose}
                aria-label="Close"
                className="w-10 h-10 flex items-center justify-center transition-opacity hover:opacity-60"
                style={{ color: COLORS.blue }}
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="3" y1="3" x2="15" y2="15" />
                  <line x1="15" y1="3" x2="3" y2="15" />
                </svg>
              </button>
            </div>

            <div style={{ paddingTop: 32 }}>{children}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

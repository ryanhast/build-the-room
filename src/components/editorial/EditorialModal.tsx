"use client";

import { useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COLORS, RAMP } from "@/lib/type-scale";

interface EditorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  /** Overlay can be "sheet" (slides from bottom) or "center" (fades in). */
  variant?: "sheet" | "center";
  /** Max width of the modal content box. Default 560 for forms. */
  maxWidth?: number;
}

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

/**
 * White-canvas modal shell used by all Editorial dialog UIs.
 * - Esc closes
 * - Focus trapped within the modal
 * - Focus restored to previously-active element on close
 * - Clicking the scrim closes (the content box stops propagation)
 * - Scrim is 40% blue; looks like ink soaking through the page
 */
export default function EditorialModal({
  isOpen,
  onClose,
  title,
  children,
  variant = "center",
  maxWidth = 560,
}: EditorialModalProps) {
  const contentRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previouslyFocused.current = document.activeElement as HTMLElement | null;

    const node = contentRef.current;
    if (!node) return;

    // Focus first interactive element inside the modal.
    const focusables = node.querySelectorAll<HTMLElement>(FOCUSABLE);
    requestAnimationFrame(() => focusables[0]?.focus());

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "Tab" && node) {
        // Trap focus: wrap from last→first and first→last.
        const items = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      previouslyFocused.current?.focus?.();
    };
  }, [isOpen, onClose]);

  const scrimAnim = {
    initial: { opacity: 0 },
    animate: { opacity: 1 },
    exit: { opacity: 0 },
    transition: { duration: 0.2 },
  };

  const contentAnim =
    variant === "sheet"
      ? ({
          initial: { opacity: 0, y: "100%" },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: "100%" },
          transition: { type: "spring" as const, damping: 28, stiffness: 300 },
        } as const)
      : ({
          initial: { opacity: 0, scale: 0.97 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 0.97 },
          transition: { duration: 0.18, ease: "easeOut" as const },
        } as const);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="scrim"
          {...scrimAnim}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          // Invisible scrim — still captures clicks so tapping outside closes the modal,
          // but the two-color rule forbids any blue/white tint on top of content.
          style={{ backgroundColor: "rgba(255,255,255,0.001)" }}
        >
          <motion.div
            ref={contentRef}
            key="content"
            {...contentAnim}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="editorial-canvas w-full"
            style={{
              maxWidth,
              maxHeight: "calc(100vh - 32px)",
              overflow: "auto",
              padding: "28px 28px 24px",
              border: `1px solid ${COLORS.blue}`,
              position: "relative",
            }}
          >
            <div
              className="flex items-center justify-between"
              style={{
                paddingBottom: 16,
                marginBottom: 20,
                borderBottom: `1px solid ${COLORS.blue}`,
              }}
            >
              <h2 style={{ fontSize: RAMP.emphasis, fontWeight: 700, letterSpacing: "-0.01em", margin: 0 }}>
                {title}
              </h2>
              <button
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 flex items-center justify-center"
                style={{ color: COLORS.blue }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <line x1="3" y1="3" x2="13" y2="13" />
                  <line x1="13" y1="3" x2="3" y2="13" />
                </svg>
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

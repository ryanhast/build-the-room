"use client";

import { useCallback, useRef } from "react";
import type { DragControls } from "framer-motion";

const DEFAULT_DELAY_MS = 450;
const MOVE_CANCEL_PX = 8;

/**
 * Long-press-to-drag handlers compatible with framer-motion's Reorder.Item
 * + useDragControls. The press timer fires `controls.start(event)` so the
 * Reorder.Item begins drag from the original pointer-down event. Designed
 * for iOS Safari: captures the pointer when the long-press fires, keeps
 * `touch-action` natural until the drag is live (caller flips it via state).
 */
export function useLongPressDrag(controls: DragControls, delayMs: number = DEFAULT_DELAY_MS) {
  const stateRef = useRef({
    timer: null as number | null,
    fired: false,
    startX: 0,
    startY: 0,
  });

  const cancel = useCallback(() => {
    const s = stateRef.current;
    if (s.timer !== null) {
      window.clearTimeout(s.timer);
      s.timer = null;
    }
  }, []);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      cancel();
      const s = stateRef.current;
      s.startX = e.clientX;
      s.startY = e.clientY;
      s.fired = false;
      const native = e.nativeEvent;
      const target = e.currentTarget as Element & {
        setPointerCapture?: (id: number) => void;
      };
      const pointerId = e.pointerId;

      s.timer = window.setTimeout(() => {
        s.timer = null;
        s.fired = true;
        // Capture the pointer to keep iOS from converting movement to scroll
        // once we hand the gesture to framer-motion.
        try {
          target.setPointerCapture?.(pointerId);
        } catch {
          // setPointerCapture can throw if the pointer was already released.
        }
        controls.start(native);
        if (typeof navigator !== "undefined" && "vibrate" in navigator) {
          navigator.vibrate?.(15);
        }
      }, delayMs);
    },
    [cancel, controls, delayMs]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      const s = stateRef.current;
      if (s.timer === null) return;
      if (
        Math.abs(e.clientX - s.startX) > MOVE_CANCEL_PX ||
        Math.abs(e.clientY - s.startY) > MOVE_CANCEL_PX
      ) {
        cancel();
      }
    },
    [cancel]
  );

  const suppressClickIfPressed = useCallback((e: React.MouseEvent) => {
    if (stateRef.current.fired) {
      e.preventDefault();
      e.stopPropagation();
      stateRef.current.fired = false;
    }
  }, []);

  return {
    pressHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onPointerLeave: cancel,
      onContextMenu: (e: React.SyntheticEvent) => e.preventDefault(),
    },
    suppressClickIfPressed,
  };
}

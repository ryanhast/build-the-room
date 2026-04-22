"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DragControls } from "framer-motion";

const DEFAULT_DELAY_MS = 450;
const MOVE_CANCEL_PX = 8;

/**
 * Long-press-to-drag handlers compatible with framer-motion's Reorder.Item
 * + useDragControls.
 *
 * iOS-specific gotcha: React's onTouchMove is registered as a passive
 * listener, which means we cannot call preventDefault on it to stop the
 * browser from scrolling once we've decided this gesture is a drag. We
 * solve that by attaching a NON-passive touchmove listener via the
 * returned ref. Once the long-press timer has fired, we preventDefault on
 * subsequent touchmove events so iOS doesn't steal the gesture for scroll.
 *
 * Apply the returned `ref` to the element that should be the gesture
 * target, and spread `pressHandlers` on the same element. Attach
 * `suppressClickIfPressed` to the click handler to swallow the synthetic
 * click iOS dispatches after a long-press.
 */
export function useLongPressDrag<T extends HTMLElement = HTMLElement>(
  controls: DragControls,
  delayMs: number = DEFAULT_DELAY_MS
) {
  const ref = useRef<T | null>(null);
  const [grabbed, setGrabbed] = useState(false);
  const stateRef = useRef({
    timer: null as number | null,
    fired: false,
    startX: 0,
    startY: 0,
  });

  // Non-passive touchmove listener — only registered via addEventListener
  // because React's synthetic onTouchMove is always passive.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onTouchMove = (e: TouchEvent) => {
      if (stateRef.current.fired) {
        e.preventDefault();
      }
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, []);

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
        setGrabbed(true);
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

  const release = useCallback(() => {
    cancel();
    setGrabbed(false);
    // Defer clearing `fired` so the suppressClickIfPressed handler that
    // runs immediately after pointerup can still see we long-pressed.
    setTimeout(() => {
      stateRef.current.fired = false;
    }, 50);
  }, [cancel]);

  const suppressClickIfPressed = useCallback((e: React.MouseEvent) => {
    if (stateRef.current.fired) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  return {
    ref,
    /** True from the moment the long-press timer fires until pointerup or drag end. */
    grabbed,
    pressHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: release,
      onPointerCancel: release,
      onContextMenu: (e: React.SyntheticEvent) => e.preventDefault(),
    },
    suppressClickIfPressed,
  };
}

"use client";

import { useEffect, useRef } from "react";
import { useSpring, useMotionValue, motion } from "framer-motion";

interface AnimatedNumberProps {
  value: number;
  className?: string;
  duration?: number;
  style?: React.CSSProperties;
}

export default function AnimatedNumber({
  value,
  className = "stat-number",
  duration = 0.8,
  style,
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Start motion value at 0 so there's a nice entrance animation from 0 → value
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, {
    stiffness: 100,
    damping: 20,
    duration: duration * 1000,
  });

  useEffect(() => {
    motionValue.set(value);
  }, [value, motionValue]);

  useEffect(() => {
    // Set initial text content so zero renders even when spring has no delta
    if (ref.current) {
      ref.current.textContent = Math.round(springValue.get()).toString();
    }
    const unsubscribe = springValue.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = Math.round(latest).toString();
      }
    });
    return unsubscribe;
  }, [springValue]);

  // Render "0" as initial fallback so first paint isn't blank if JS is slow.
  // The spring will animate 0 → value once mounted.
  return (
    <motion.span ref={ref} className={className} style={style}>
      0
    </motion.span>
  );
}

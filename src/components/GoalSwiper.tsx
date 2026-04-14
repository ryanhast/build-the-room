"use client";

import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { GoalContext } from "@/lib/types";

interface GoalSwiperProps {
  contexts: GoalContext[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  children: (context: GoalContext) => React.ReactNode;
}

export default function GoalSwiper({
  contexts,
  activeIndex,
  onChangeIndex,
  children,
}: GoalSwiperProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragStart, setDragStart] = useState(0);

  if (contexts.length === 0) return null;

  const activeContext = contexts[activeIndex];

  function handleDragStart(_: unknown, info: { point: { x: number } }) {
    setDragStart(info.point.x);
  }

  function handleDragEnd(_: unknown, info: { point: { x: number }; velocity: { x: number } }) {
    const diff = info.point.x - dragStart;
    const velocity = info.velocity.x;

    if (diff > 60 || velocity > 300) {
      // Swipe right - previous context
      if (activeIndex > 0) onChangeIndex(activeIndex - 1);
    } else if (diff < -60 || velocity < -300) {
      // Swipe left - next context
      if (activeIndex < contexts.length - 1) onChangeIndex(activeIndex + 1);
    }
  }

  return (
    <div ref={containerRef} className="w-full">
      {/* Header with context name and dots */}
      <div className="flex items-center justify-between px-5 pt-6 pb-4">
        <h1 className="font-display text-2xl font-bold text-text">
          {activeContext.name}
        </h1>
        <div className="flex gap-2">
          {contexts.map((ctx, i) => (
            <button
              key={ctx.id}
              onClick={() => onChangeIndex(i)}
              className="w-2.5 h-2.5 rounded-full transition-all duration-200"
              style={{
                backgroundColor:
                  i === activeIndex ? "#FFFFFF" : "rgba(255,255,255,0.25)",
                transform: i === activeIndex ? "scale(1.2)" : "scale(1)",
              }}
            />
          ))}
        </div>
      </div>

      {/* Swipeable content */}
      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className="touch-pan-y"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeContext.slug}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
          >
            {children(activeContext)}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

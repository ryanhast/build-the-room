"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { GoalContext } from "@/lib/types";

const GOAL_DOTS: Record<string, string> = {
  career: "#FFE500",
  donkey: "#E85D3A",
  "casa-brulosa": "#D4C5E2",
};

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
  const [dragStart, setDragStart] = useState(0);

  if (contexts.length === 0) return null;

  const activeContext = contexts[activeIndex];

  function handleDragStart(_: unknown, info: { point: { x: number } }) {
    setDragStart(info.point.x);
  }

  function handleDragEnd(
    _: unknown,
    info: { point: { x: number }; velocity: { x: number } }
  ) {
    const diff = info.point.x - dragStart;
    const velocity = info.velocity.x;

    if (diff > 60 || velocity > 300) {
      if (activeIndex > 0) onChangeIndex(activeIndex - 1);
    } else if (diff < -60 || velocity < -300) {
      if (activeIndex < contexts.length - 1) onChangeIndex(activeIndex + 1);
    }
  }

  return (
    <div className="w-full">
      {/* Header */}
      <div className="px-5 pt-8 pb-2">
        <h1
          className="text-[32px] font-bold text-text leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {activeContext.name}
        </h1>
      </div>

      {/* Goal switcher pills */}
      <div className="px-5 pb-5 flex gap-2 overflow-x-auto">
        {contexts.map((ctx, i) => {
          const isActive = i === activeIndex;
          const dotColor = GOAL_DOTS[ctx.slug] || "#FFFFFF";
          return (
            <button
              key={ctx.id}
              onClick={() => onChangeIndex(i)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                isActive
                  ? "bg-white text-[#000000]"
                  : "bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.55)] hover:text-[rgba(255,255,255,0.8)]"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: dotColor }}
              />
              {ctx.name}
            </button>
          );
        })}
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
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {children(activeContext)}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

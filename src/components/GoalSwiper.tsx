"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COLORS, TYPE } from "@/lib/type-scale";
import type { Goal } from "@/lib/types";

interface GoalSwiperProps {
  goals: Goal[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onAddGoal?: () => void;
  children: (goal: Goal) => React.ReactNode;
}

export default function GoalSwiper({
  goals,
  activeIndex,
  onChangeIndex,
  onAddGoal,
  children,
}: GoalSwiperProps) {
  const [dragStart, setDragStart] = useState(0);

  if (goals.length === 0) return null;

  const activeGoal = goals[activeIndex];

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
      if (activeIndex < goals.length - 1) onChangeIndex(activeIndex + 1);
    }
  }

  return (
    <div className="w-full">
      <div
        className="flex gap-2 overflow-x-auto items-center"
        style={{
          padding: "20px 24px 16px",
          borderBottom: `1px solid ${COLORS.blue}`,
        }}
      >
        {goals.map((goal, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={goal.id}
              onClick={() => onChangeIndex(i)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 14px",
                border: `1px solid ${COLORS.blue}`,
                background: isActive ? COLORS.blue : "transparent",
                color: isActive ? COLORS.bg : COLORS.blue,
                ...TYPE.caption,
                
                whiteSpace: "nowrap",
                cursor: "pointer",
                borderRadius: 0,
                transition: "background 150ms, color 150ms",
              }}
            >
              {goal.short_name || goal.title.split(" ").slice(0, 2).join(" ")}
            </button>
          );
        })}
        {onAddGoal && (
          <button
            onClick={onAddGoal}
            aria-label="New goal"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              border: `1px solid ${COLORS.blue}`,
              background: "transparent",
              color: COLORS.blue,
              ...TYPE.body,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            +
          </button>
        )}
      </div>

      <motion.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0}
        // Without this, a slightly-diagonal swipe on iOS engages the x-drag
        // and competes with native vertical scroll — perceived as "scroll
        // jitters / bounces." dragDirectionLock makes the gesture commit to
        // one axis (x or y) on first move and stick with it, so vertical
        // pans never trigger the horizontal drag.
        dragDirectionLock
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className="touch-pan-y"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeGoal.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
          >
            {children(activeGoal)}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

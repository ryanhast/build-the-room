"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
      <div className="px-5 pt-8 pb-2">
        <h1
          className="text-[32px] font-bold text-text leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {activeGoal.title.length > 30
            ? activeGoal.title.split(" ").slice(0, 4).join(" ")
            : activeGoal.title}
        </h1>
      </div>

      <div className="px-5 pb-5 flex gap-2 overflow-x-auto items-center">
        {goals.map((goal, i) => {
          const isActive = i === activeIndex;
          return (
            <button
              key={goal.id}
              onClick={() => onChangeIndex(i)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200 ${
                isActive
                  ? "bg-white text-[#000000]"
                  : "bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.55)] hover:text-[rgba(255,255,255,0.8)]"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: goal.color }}
              />
              {goal.title.split(" ").slice(0, 2).join(" ")}
            </button>
          );
        })}
        {onAddGoal && (
          <button
            onClick={onAddGoal}
            className="flex items-center justify-center w-8 h-8 rounded-full bg-[rgba(255,255,255,0.08)] text-[rgba(255,255,255,0.4)] hover:text-[rgba(255,255,255,0.7)] transition-colors flex-shrink-0"
          >
            +
          </button>
        )}
      </div>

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

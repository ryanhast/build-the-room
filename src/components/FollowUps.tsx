"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase";
import type { FollowUp } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function FollowUpsCard({ pendingCount }: { pendingCount: number }) {
  return (
    <div>
      <CardLabel variant="followup">Follow Ups</CardLabel>
      <AnimatedNumber value={pendingCount} className="stat-number" />
      <p className="card-subtitle">{pendingCount === 1 ? "to do" : "to do"}</p>
    </div>
  );
}

export function FollowUpsDetail({ userId }: { userId: string }) {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [input, setInput] = useState("");
  const [personName, setPersonName] = useState("");
  const [showCompleted, setShowCompleted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("follow_ups")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setFollowUps(data);
      });
  }, [supabase, userId]);

  async function submit() {
    const text = input.trim();
    if (!text) return;
    const optimistic: FollowUp = {
      id: crypto.randomUUID(),
      user_id: userId,
      person_name: personName.trim() || text,
      context: text,
      job_id: null,
      contacted: false,
      contacted_at: null,
      created_at: new Date().toISOString(),
    };
    setFollowUps((prev) => [optimistic, ...prev]);
    setInput("");
    setPersonName("");

    const { error } = await supabase.from("follow_ups").insert({
      user_id: userId,
      person_name: personName.trim() || text,
      context: text,
    });
    if (error)
      setFollowUps((prev) => prev.filter((f) => f.id !== optimistic.id));
  }

  async function toggleComplete(id: string) {
    const item = followUps.find((f) => f.id === id);
    if (!item) return;
    const newContacted = !item.contacted;
    const now = new Date().toISOString();

    setFollowUps((prev) =>
      prev.map((f) =>
        f.id === id
          ? { ...f, contacted: newContacted, contacted_at: newContacted ? now : null }
          : f
      )
    );

    await supabase
      .from("follow_ups")
      .update({
        contacted: newContacted,
        contacted_at: newContacted ? now : null,
      })
      .eq("id", id);
  }

  const pending = followUps.filter((f) => !f.contacted);
  const completed = followUps.filter((f) => f.contacted);

  return (
    <div>
      {/* Add form */}
      <div className="mb-6">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Follow up with recruiter about next steps..."
          className="w-full px-4 py-3 text-[15px] mb-2"
          autoFocus
        />
        <input
          value={personName}
          onChange={(e) => setPersonName(e.target.value)}
          placeholder="Person name (optional)"
          className="w-full px-4 py-3 text-[14px] mb-3"
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Add follow-up
        </button>
      </div>

      {/* Pending items */}
      <div className="space-y-2">
        {pending.map((f) => (
          <motion.div
            key={f.id}
            animate={f.contacted ? { scale: [1, 1.02, 1] } : {}}
            transition={{ duration: 0.2 }}
            className="flex items-start gap-3 p-4 rounded-[14px] bg-black/5"
          >
            <button
              onClick={() => toggleComplete(f.id)}
              className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 border-black/20 transition-all duration-200"
            />
            <div className="flex-1 min-w-0">
              <p className="text-[15px]">{f.context || f.person_name}</p>
              {f.context && f.person_name !== f.context && (
                <p className="text-[12px] opacity-40 mt-0.5">
                  {f.person_name}
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Completed */}
      {completed.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => setShowCompleted(!showCompleted)}
            className="text-[12px] opacity-40 hover:opacity-60 transition-opacity"
          >
            {showCompleted ? "Hide" : "Show"} completed ({completed.length})
          </button>
          {showCompleted && (
            <div className="space-y-2 mt-2">
              {completed.map((f) => (
                <motion.div
                  key={f.id}
                  className="flex items-start gap-3 p-4 rounded-[14px] bg-black/3 opacity-45"
                >
                  <button
                    onClick={() => toggleComplete(f.id)}
                    className="mt-0.5 w-5 h-5 flex-shrink-0 rounded-[4px] border-2 bg-[#1a1a1a] border-[#1a1a1a]"
                  />
                  <p className="text-[14px] line-through">
                    {f.context || f.person_name}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {pending.length === 0 && completed.length === 0 && (
        <p className="text-[14px] opacity-35 text-center mt-4">
          No follow-ups yet.
        </p>
      )}
    </div>
  );
}

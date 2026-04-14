"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import type { FollowUp } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function FollowUpsCard({ pendingCount }: { pendingCount: number }) {
  return (
    <div>
      <CardLabel variant="followup">Follow Ups</CardLabel>
      <AnimatedNumber value={pendingCount} className="stat-number" />
      <p className="card-subtitle">people to reach out to</p>
    </div>
  );
}

export function FollowUpsDetail({ userId }: { userId: string }) {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [input, setInput] = useState("");
  const [context, setContext] = useState("");
  const [showContacted, setShowContacted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("follow_ups")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        if (data) setFollowUps(data);
      });
  }, [supabase, userId]);

  async function submit() {
    const name = input.trim();
    if (!name) return;
    const optimistic: FollowUp = {
      id: crypto.randomUUID(),
      user_id: userId,
      person_name: name,
      context: context.trim() || null,
      job_id: null,
      contacted: false,
      contacted_at: null,
      created_at: new Date().toISOString(),
    };
    setFollowUps((prev) => [optimistic, ...prev]);
    setInput("");
    setContext("");

    const { error } = await supabase.from("follow_ups").insert({
      user_id: userId,
      person_name: name,
      context: context.trim() || null,
    });
    if (error)
      setFollowUps((prev) => prev.filter((f) => f.id !== optimistic.id));
  }

  async function markContacted(id: string) {
    const now = new Date().toISOString();
    setFollowUps((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, contacted: true, contacted_at: now } : f
      )
    );
    await supabase
      .from("follow_ups")
      .update({ contacted: true, contacted_at: now })
      .eq("id", id);
  }

  const pending = followUps.filter((f) => !f.contacted);
  const contacted = followUps.filter((f) => f.contacted);

  return (
    <div>
      <div className="mb-6">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Follow up with..."
          className="w-full px-4 py-3 text-[15px] mb-2"
          autoFocus
        />
        <input
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="Context (how you know them, why follow up)"
          className="w-full px-4 py-3 text-[15px] mb-3"
        />
        <button
          onClick={submit}
          disabled={!input.trim()}
          className="w-full py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Add to list
        </button>
      </div>

      <div className="space-y-2">
        {pending.map((f) => (
          <div
            key={f.id}
            className="flex items-center justify-between p-4 rounded-[14px] bg-black/5"
          >
            <div className="flex-1 min-w-0">
              <p className="text-[15px] font-medium">{f.person_name}</p>
              {f.context && (
                <p className="text-[12px] opacity-45">{f.context}</p>
              )}
            </div>
            <button
              onClick={() => markContacted(f.id)}
              className="label-pill bg-black/8 cursor-pointer hover:bg-black/12 transition-colors flex-shrink-0 ml-2"
            >
              Done
            </button>
          </div>
        ))}
      </div>

      {contacted.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => setShowContacted(!showContacted)}
            className="text-[12px] opacity-40 hover:opacity-60 transition-opacity"
          >
            {showContacted ? "Hide" : "Show"} contacted ({contacted.length})
          </button>
          {showContacted && (
            <div className="space-y-2 mt-2">
              {contacted.map((f) => (
                <div key={f.id} className="p-4 rounded-[14px] bg-black/3 opacity-45">
                  <p className="text-[14px]">{f.person_name}</p>
                  {f.context && (
                    <p className="text-[11px] opacity-60">{f.context}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

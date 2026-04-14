"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import type { NorthStar, Goal } from "@/lib/types";
type GoalContext = Goal;
import { CardLabel } from "./BentoCard";

export function CompassCard({ context }: { context: GoalContext }) {
  return (
    <div>
      <CardLabel variant="compass">North Star</CardLabel>
      <p className="text-[16px] font-medium leading-snug line-clamp-3">
        {context.title}
      </p>
    </div>
  );
}

export function CompassDetail({ userId }: { userId: string }) {
  const [active, setActive] = useState<NorthStar | null>(null);
  const [archived, setArchived] = useState<NorthStar[]>([]);
  const [editing, setEditing] = useState(false);
  const [input, setInput] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("north_stars")
      .select("*")
      .eq("user_id", userId)
      .eq("active", true)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) {
          setActive(data);
          setInput(data.text);
        }
      });

    supabase
      .from("north_stars")
      .select("*")
      .eq("user_id", userId)
      .eq("active", false)
      .order("archived_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setArchived(data);
      });
  }, [supabase, userId]);

  async function save() {
    const text = input.trim();
    if (!text) return;
    if (active) {
      await supabase
        .from("north_stars")
        .update({ active: false, archived_at: new Date().toISOString() })
        .eq("id", active.id);
      setArchived((prev) => [
        { ...active, active: false, archived_at: new Date().toISOString() },
        ...prev,
      ]);
    }
    const { data } = await supabase
      .from("north_stars")
      .insert({ user_id: userId, text })
      .select()
      .single();
    if (data) {
      setActive(data);
      setEditing(false);
    }
  }

  return (
    <div>
      {!editing && active ? (
        <div className="mb-6">
          <p className="text-[17px] font-medium leading-relaxed">{active.text}</p>
          <button
            onClick={() => setEditing(true)}
            className="mt-4 text-[12px] opacity-40 hover:opacity-70 transition-opacity"
          >
            Edit
          </button>
        </div>
      ) : (
        <div className="mb-6">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you building toward?"
            className="w-full px-4 py-3 text-[15px] min-h-[120px] resize-none"
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={save}
              disabled={!input.trim()}
              className="py-2.5 px-5 text-[14px] font-medium rounded-[10px] bg-black/10 disabled:opacity-30"
            >
              Save
            </button>
            {active && (
              <button
                onClick={() => {
                  setEditing(false);
                  setInput(active.text);
                }}
                className="py-2.5 px-4 text-[14px] opacity-45"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {archived.length > 0 && (
        <div>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-[12px] opacity-40 hover:opacity-70 transition-opacity"
          >
            {showHistory ? "Hide history" : "Show history"}
          </button>
          {showHistory && (
            <div className="mt-3 space-y-2">
              {archived.map((star) => (
                <div key={star.id} className="p-4 rounded-[14px] bg-black/5">
                  <p className="text-[14px] opacity-55">{star.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Compass({ userId }: { userId: string }) {
  return <CompassDetail userId={userId} />;
}

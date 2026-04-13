"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateHuman } from "@/lib/dates";
import type { NorthStar } from "@/lib/types";

export default function Compass({ userId }: { userId: string }) {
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
      .then(({ data }) => {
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
      .then(({ data }) => {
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
      <h2 className="font-serif text-2xl mb-6">Compass</h2>

      {!editing && active ? (
        <div className="mb-8">
          <p className="font-serif text-xl italic text-text leading-relaxed">
            {active.text}
          </p>
          <button
            onClick={() => setEditing(true)}
            className="mt-4 text-xs text-dim transition-colors duration-150 hover:text-accent"
          >
            Edit
          </button>
        </div>
      ) : (
        <div className="mb-8">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you building toward?"
            className="w-full px-4 py-3 text-sm min-h-[120px] resize-none"
          />
          <div className="flex gap-2 mt-3">
            <button
              onClick={save}
              disabled={!input.trim()}
              className="bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
            >
              Save
            </button>
            {active && (
              <button
                onClick={() => {
                  setEditing(false);
                  setInput(active.text);
                }}
                className="text-dim px-4 py-3 text-sm transition-colors duration-150 hover:text-text"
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
            className="text-xs text-dim transition-colors duration-150 hover:text-accent"
          >
            {showHistory ? "Hide history" : "Show history"}
          </button>
          {showHistory && (
            <div className="mt-4 space-y-3">
              {archived.map((star) => (
                <div key={star.id} className="border-b border-border pb-3">
                  <p className="text-sm text-dim">{star.text}</p>
                  {star.archived_at && (
                    <p className="text-xs text-dim mt-1">
                      {formatDateHuman(star.archived_at.split("T")[0])}
                    </p>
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

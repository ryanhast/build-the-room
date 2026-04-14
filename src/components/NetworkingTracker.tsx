"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { formatDateISO, formatDateHuman } from "@/lib/dates";
import type { NetworkingEvent, NetworkingType } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

const TYPE_LABELS: Record<NetworkingType, string> = {
  call: "Call",
  coffee: "Coffee",
  meeting: "Meeting",
};

export function NetworkingCard({ count }: { count: number }) {
  return (
    <div>
      <CardLabel variant="network">Networking</CardLabel>
      <div className="flex items-baseline">
        <AnimatedNumber value={count} className="stat-number" />
        <span className="stat-secondary ml-0.5">/3</span>
      </div>
      <p className="card-subtitle">conversations this week</p>
    </div>
  );
}

export function NetworkingDetail({ userId }: { userId: string }) {
  const [events, setEvents] = useState<NetworkingEvent[]>([]);
  const [form, setForm] = useState({
    person_name: "",
    type: "coffee" as NetworkingType,
    notes: "",
  });
  const supabase = createClient();
  const today = formatDateISO(new Date());

  useEffect(() => {
    supabase
      .from("networking_events")
      .select("*")
      .eq("user_id", userId)
      .order("date", { ascending: false })
      .limit(50)
      .then(({ data }: any) => {
        if (data) setEvents(data);
      });
  }, [supabase, userId]);

  async function submit() {
    if (!form.person_name.trim()) return;
    const optimistic: NetworkingEvent = {
      id: crypto.randomUUID(),
      user_id: userId,
      person_name: form.person_name,
      type: form.type,
      date: today,
      notes: form.notes || null,
      job_id: null,
      created_at: new Date().toISOString(),
    };
    setEvents((prev) => [optimistic, ...prev]);
    setForm({ person_name: "", type: "coffee", notes: "" });

    const { error } = await supabase.from("networking_events").insert({
      user_id: userId,
      person_name: form.person_name,
      type: form.type,
      date: today,
      notes: form.notes || null,
    });
    if (error) setEvents((prev) => prev.filter((e) => e.id !== optimistic.id));
  }

  return (
    <div>
      <div className="mb-6">
        <input
          value={form.person_name}
          onChange={(e) =>
            setForm((f) => ({ ...f, person_name: e.target.value }))
          }
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          placeholder="Who did you connect with?"
          className="w-full px-4 py-3 text-[15px] mb-2"
          autoFocus
        />
        <div className="flex gap-2 mb-2">
          {(["call", "coffee", "meeting"] as NetworkingType[]).map((t) => (
            <button
              key={t}
              onClick={() => setForm((f) => ({ ...f, type: t }))}
              className={`label-pill cursor-pointer ${form.type === t ? "bg-black/15" : "bg-black/5"}`}
            >
              {TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <textarea
          value={form.notes}
          onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
          placeholder="Notes (optional)"
          className="w-full px-4 py-3 text-[15px] min-h-[60px] resize-none mb-3"
        />
        <button
          onClick={submit}
          disabled={!form.person_name.trim()}
          className="w-full py-3 text-[15px] font-medium rounded-[14px] bg-black/10 disabled:opacity-30 transition-colors hover:bg-black/15"
        >
          Log connection
        </button>
      </div>

      <div className="space-y-3">
        {events.map((event) => (
          <div key={event.id} className="p-4 rounded-[14px] bg-black/5">
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-medium">{event.person_name}</span>
              <span className="label-pill bg-black/8">
                {TYPE_LABELS[event.type as NetworkingType]}
              </span>
            </div>
            <p className="text-[11px] opacity-45 mt-1">
              {formatDateHuman(event.date)}
            </p>
            {event.notes && (
              <p className="text-[13px] opacity-55 mt-1">{event.notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

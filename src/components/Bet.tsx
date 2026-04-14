"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, getQuarterDates, formatDateHuman } from "@/lib/dates";
import type { Bet as BetType, Goal } from "@/lib/types";
type GoalContext = Goal;
import AnimatedNumber from "./AnimatedNumber";
import { CardLabel } from "./BentoCard";

export function BetCard({ context }: { context: GoalContext }) {
  const days = context.deadline ? Math.max(0, daysUntil(context.deadline)) : 0;
  return (
    <div>
      <CardLabel variant="bet">Goal</CardLabel>
      <div className="flex items-baseline gap-2 mb-3">
        <AnimatedNumber value={days} className="stat-hero" />
        <span className="card-subtitle mt-0">days left</span>
      </div>
      <p className="text-[15px] leading-relaxed opacity-75">
        {context.measurement || context.title}
      </p>
    </div>
  );
}

export function BetDetail({ userId }: { userId: string }) {
  const [bets, setBets] = useState<BetType[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showOutcome, setShowOutcome] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [outcomeText, setOutcomeText] = useState("");
  const [outcomeRating, setOutcomeRating] = useState(3);
  const [showPast, setShowPast] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("bets")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setBets(data);
      });
  }, [supabase, userId]);

  const activeBets = bets.filter((b) => b.active);
  const pastBets = bets.filter((b) => !b.active);
  const needsOutcome = activeBets.find(
    (b) => daysUntil(b.end_date) < 0 && !b.outcome
  );

  async function createBet() {
    const text = input.trim();
    if (!text) return;
    const { start_date, end_date } = getQuarterDates(new Date());
    const optimistic: BetType = {
      id: crypto.randomUUID(),
      user_id: userId,
      text,
      start_date,
      end_date,
      outcome: null,
      outcome_rating: null,
      active: true,
      created_at: new Date().toISOString(),
    };
    setBets((prev) => [optimistic, ...prev]);
    setInput("");
    setShowForm(false);

    const { error } = await supabase
      .from("bets")
      .insert({ user_id: userId, text, start_date, end_date });
    if (error) setBets((prev) => prev.filter((b) => b.id !== optimistic.id));
  }

  async function recordOutcome(betId: string) {
    const outcome = outcomeText.trim();
    if (!outcome) return;
    setBets((prev) =>
      prev.map((b) =>
        b.id === betId
          ? { ...b, outcome, outcome_rating: outcomeRating, active: false }
          : b
      )
    );
    setShowOutcome(null);
    setOutcomeText("");
    setOutcomeRating(3);

    await supabase
      .from("bets")
      .update({ outcome, outcome_rating: outcomeRating, active: false })
      .eq("id", betId);
  }

  return (
    <div>
      {needsOutcome && (
        <div className="p-5 rounded-[14px] bg-black/8 mb-5">
          <p className="card-label" style={{ color: "#8C7D00" }}>
            Bet expired - record outcome
          </p>
          <p className="text-[15px] mb-3">{needsOutcome.text}</p>
          {showOutcome === needsOutcome.id ? (
            <div>
              <textarea
                value={outcomeText}
                onChange={(e) => setOutcomeText(e.target.value)}
                placeholder="What happened?"
                className="w-full px-4 py-3 text-[15px] min-h-[80px] resize-none mb-3"
              />
              <div className="flex items-center gap-2 mb-4">
                <span className="text-[12px] opacity-50">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setOutcomeRating(n)}
                    className={`w-9 h-9 text-[13px] rounded-[10px] transition-colors ${
                      outcomeRating === n ? "bg-black/20 font-bold" : "bg-black/5"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                onClick={() => recordOutcome(needsOutcome.id)}
                disabled={!outcomeText.trim()}
                className="px-5 py-2.5 text-[13px] font-medium rounded-[10px] bg-black/12 disabled:opacity-30"
              >
                Save
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowOutcome(needsOutcome.id)}
              className="label-pill bg-black/10 cursor-pointer"
            >
              Record outcome
            </button>
          )}
        </div>
      )}

      {activeBets
        .filter((b) => b.id !== needsOutcome?.id)
        .map((bet) => {
          const days = daysUntil(bet.end_date);
          return (
            <div key={bet.id} className="mb-5 p-5 rounded-[14px] bg-black/5">
              <p className="text-[15px] font-medium">{bet.text}</p>
              <div className="flex items-center gap-2 mt-3">
                <span className="label-pill bg-black/8">Active</span>
                <span className="text-[12px] opacity-50">
                  {days > 0 ? `${days} days left` : "Expired"}
                </span>
              </div>
            </div>
          );
        })}

      {!needsOutcome && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 text-[15px] rounded-[14px] bg-black/8 transition-colors hover:bg-black/12 mb-5"
        >
          + New bet
        </button>
      )}

      {showForm && (
        <div className="mb-5">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you betting on this quarter?"
            className="w-full px-4 py-3 text-[15px] min-h-[80px] resize-none"
            autoFocus
          />
          <p className="text-[11px] opacity-35 mt-1 mb-3">
            Runs through end of current quarter
          </p>
          <div className="flex gap-2">
            <button
              onClick={createBet}
              disabled={!input.trim()}
              className="px-5 py-2.5 text-[13px] font-medium rounded-[10px] bg-black/12 disabled:opacity-30"
            >
              Place bet
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setInput("");
              }}
              className="px-4 py-2.5 text-[13px] opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {pastBets.length > 0 && (
        <div className="mt-6">
          <button
            onClick={() => setShowPast(!showPast)}
            className="text-[12px] opacity-45 hover:opacity-70 transition-opacity"
          >
            {showPast ? "Hide past bets" : `Past bets (${pastBets.length})`}
          </button>
          {showPast && (
            <div className="mt-3 space-y-2">
              {pastBets.map((bet) => (
                <div key={bet.id} className="p-4 rounded-[14px] bg-black/5 opacity-55">
                  <p className="text-[14px]">{bet.text}</p>
                  {bet.outcome && (
                    <p className="text-[12px] opacity-60 mt-1">{bet.outcome}</p>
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

export default function Bet({ userId }: { userId: string }) {
  return <BetDetail userId={userId} />;
}

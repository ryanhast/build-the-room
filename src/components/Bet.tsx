"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, getQuarterDates, formatDateHuman } from "@/lib/dates";
import type { Bet as BetType, GoalContext } from "@/lib/types";
import AnimatedNumber from "./AnimatedNumber";

export function BetCard({ context }: { context: GoalContext }) {
  const days = daysUntil(context.bet_end_date);
  return (
    <div>
      <div className="label-pill bg-black/8 mb-3">90-Day Bet</div>
      <p className="text-sm font-medium leading-snug line-clamp-3 mb-3">
        {context.bet_text}
      </p>
      <div className="flex items-baseline gap-1">
        <AnimatedNumber value={Math.max(0, days)} className="stat-number-sm" />
        <span className="text-sm opacity-50">days left</span>
      </div>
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
      .then(({ data }) => {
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
        <div className="p-4 rounded-xl bg-black/8 mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider opacity-50 mb-2">
            Bet expired - record outcome
          </p>
          <p className="text-sm mb-3">{needsOutcome.text}</p>
          {showOutcome === needsOutcome.id ? (
            <div>
              <textarea
                value={outcomeText}
                onChange={(e) => setOutcomeText(e.target.value)}
                placeholder="What happened?"
                className="w-full px-3 py-2 text-sm min-h-[80px] resize-none mb-2"
              />
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs opacity-50">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setOutcomeRating(n)}
                    className={`w-8 h-8 text-xs rounded-lg transition-colors ${
                      outcomeRating === n ? "bg-black/20" : "bg-black/5"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                onClick={() => recordOutcome(needsOutcome.id)}
                disabled={!outcomeText.trim()}
                className="label-pill bg-black/15 cursor-pointer disabled:opacity-30"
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
            <div key={bet.id} className="mb-4 p-4 rounded-xl bg-black/5">
              <p className="text-sm font-medium">{bet.text}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className="label-pill bg-black/8">Active</span>
                <span className="text-xs opacity-50">
                  {days > 0 ? `${days} days left` : "Expired"}
                </span>
              </div>
            </div>
          );
        })}

      {!needsOutcome && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="w-full py-3 text-sm rounded-xl bg-black/8 transition-colors hover:bg-black/12 mb-4"
        >
          + New bet
        </button>
      )}

      {showForm && (
        <div className="mb-4">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you betting on this quarter?"
            className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
            autoFocus
          />
          <p className="text-xs opacity-40 mt-1 mb-3">
            Runs through end of current quarter
          </p>
          <div className="flex gap-2">
            <button
              onClick={createBet}
              disabled={!input.trim()}
              className="label-pill bg-black/15 cursor-pointer disabled:opacity-30"
            >
              Place bet
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setInput("");
              }}
              className="label-pill bg-black/5 cursor-pointer"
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
            className="text-xs opacity-50 hover:opacity-80 transition-opacity"
          >
            {showPast ? "Hide past bets" : `Past bets (${pastBets.length})`}
          </button>
          {showPast && (
            <div className="mt-3 space-y-2">
              {pastBets.map((bet) => (
                <div key={bet.id} className="p-3 rounded-xl bg-black/5 opacity-60">
                  <p className="text-sm">{bet.text}</p>
                  {bet.outcome && (
                    <p className="text-xs opacity-60 mt-1">{bet.outcome}</p>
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

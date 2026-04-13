"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import { daysUntil, getQuarterDates, formatDateHuman } from "@/lib/dates";
import type { Bet as BetType } from "@/lib/types";

export default function Bet({ userId }: { userId: string }) {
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

    const { error } = await supabase.from("bets").insert({
      user_id: userId,
      text,
      start_date,
      end_date,
    });

    if (error) {
      setBets((prev) => prev.filter((b) => b.id !== optimistic.id));
    }
  }

  async function recordOutcome(betId: string) {
    const outcome = outcomeText.trim();
    if (!outcome) return;

    setBets((prev) =>
      prev.map((b) =>
        b.id === betId
          ? {
              ...b,
              outcome,
              outcome_rating: outcomeRating,
              active: false,
            }
          : b
      )
    );
    setShowOutcome(null);
    setOutcomeText("");
    setOutcomeRating(3);

    await supabase
      .from("bets")
      .update({
        outcome,
        outcome_rating: outcomeRating,
        active: false,
      })
      .eq("id", betId);
  }

  return (
    <div>
      <h2 className="font-serif text-2xl mb-6">Bet</h2>

      {needsOutcome && (
        <div className="bg-accent-bg border border-accent p-4 mb-6">
          <p className="text-sm text-accent mb-2">
            Your bet has expired. Record the outcome before making a new one.
          </p>
          <p className="text-sm text-text mb-3">{needsOutcome.text}</p>
          {showOutcome === needsOutcome.id ? (
            <div>
              <textarea
                value={outcomeText}
                onChange={(e) => setOutcomeText(e.target.value)}
                placeholder="What happened?"
                className="w-full px-3 py-2 text-sm min-h-[80px] resize-none mb-2"
              />
              <div className="flex items-center gap-2 mb-3">
                <span className="text-xs text-dim">Rating:</span>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    onClick={() => setOutcomeRating(n)}
                    className={`w-8 h-8 text-xs border transition-colors duration-150 ${
                      outcomeRating === n
                        ? "bg-accent text-bg border-accent"
                        : "border-border text-dim"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button
                onClick={() => recordOutcome(needsOutcome.id)}
                disabled={!outcomeText.trim()}
                className="bg-accent text-bg px-4 py-2 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
              >
                Save outcome
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowOutcome(needsOutcome.id)}
              className="text-xs text-accent transition-opacity duration-150 hover:opacity-80"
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
            <div key={bet.id} className="mb-6 border-b border-border pb-4">
              <p className="font-serif text-lg text-text">{bet.text}</p>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-accent">Active</span>
                <span className="text-xs text-dim">
                  {days > 0 ? `${days} days left` : "Expired"}
                </span>
              </div>
              {days <= 7 && days > 0 && (
                <p className="text-xs text-accent mt-1">Expiring soon</p>
              )}
            </div>
          );
        })}

      {!needsOutcome && !showForm && (
        <button
          onClick={() => setShowForm(true)}
          className="text-sm text-dim transition-colors duration-150 hover:text-accent mb-6"
        >
          + New bet
        </button>
      )}

      {showForm && (
        <div className="mb-6">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="What are you betting on this quarter?"
            className="w-full px-4 py-3 text-sm min-h-[80px] resize-none"
            autoFocus
          />
          <p className="text-xs text-dim mt-1 mb-3">
            Runs through end of current quarter
          </p>
          <div className="flex gap-2">
            <button
              onClick={createBet}
              disabled={!input.trim()}
              className="bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30"
            >
              Place bet
            </button>
            <button
              onClick={() => {
                setShowForm(false);
                setInput("");
              }}
              className="text-dim px-4 py-3 text-sm transition-colors duration-150 hover:text-text"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {pastBets.length > 0 && (
        <div className="mt-8">
          <button
            onClick={() => setShowPast(!showPast)}
            className="text-xs text-dim transition-colors duration-150 hover:text-accent"
          >
            {showPast ? "Hide past bets" : `Past bets (${pastBets.length})`}
          </button>
          {showPast && (
            <div className="mt-4 space-y-4">
              {pastBets.map((bet) => (
                <div key={bet.id} className="border-b border-border pb-3">
                  <p className="text-sm text-dim">{bet.text}</p>
                  {bet.outcome && (
                    <p className="text-xs text-dim mt-1">{bet.outcome}</p>
                  )}
                  {bet.outcome_rating && (
                    <span className="text-xs text-dim">
                      Rating: {bet.outcome_rating}/5
                    </span>
                  )}
                  <p className="text-xs text-dim mt-1">
                    {formatDateHuman(bet.start_date)} -{" "}
                    {formatDateHuman(bet.end_date)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

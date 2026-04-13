"use client";

export type TabId =
  | "compass"
  | "bet"
  | "weekly"
  | "daily"
  | "fear"
  | "review"
  | "reports";

const tabs: { id: TabId; label: string }[] = [
  { id: "compass", label: "Compass" },
  { id: "bet", label: "Bet" },
  { id: "weekly", label: "Weekly" },
  { id: "daily", label: "Daily" },
  { id: "fear", label: "Fear" },
  { id: "review", label: "Review" },
  { id: "reports", label: "Reports" },
];

export default function TabNav({
  active,
  onChange,
  showReviewDot,
}: {
  active: TabId;
  onChange: (tab: TabId) => void;
  showReviewDot?: boolean;
}) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface border-t border-border z-50 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-center justify-around max-w-[640px] mx-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className={`relative flex-1 py-3 text-[11px] font-medium tracking-wide transition-colors duration-150 ${
              active === tab.id ? "text-accent" : "text-dim"
            }`}
          >
            {tab.label}
            {tab.id === "review" && showReviewDot && (
              <span className="absolute top-2 right-1/4 w-1.5 h-1.5 bg-accent" />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}

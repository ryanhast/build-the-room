"use client";

import { useEffect, useState } from "react";
import type { GmailInboxResponse, GmailMessage } from "@/app/api/gmail/inbox/route";

// Account color assignment is deterministic by email, ordered as they appear.
// Uses the same palette as CalendarCard so a given account has the same color
// across both cards.
const ACCOUNT_COLORS = ["#4285F4", "#F59E0B", "#E85D3A", "#34A853", "#A78BFA"];
function colorFor(idx: number): string {
  return ACCOUNT_COLORS[idx % ACCOUNT_COLORS.length];
}

function formatRelativeDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function MessageRow({
  msg,
  labelByEmail,
  colorByEmail,
}: {
  msg: GmailMessage;
  labelByEmail: Map<string, string>;
  colorByEmail: Map<string, string>;
}) {
  const sender = msg.fromName || msg.from;
  return (
    <a
      href={msg.permalink}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-start gap-2.5 group"
    >
      <span
        className="w-1.5 h-1.5 rounded-full mt-[7px] flex-shrink-0"
        style={{ backgroundColor: colorByEmail.get(msg.accountEmail) || "#F08060" }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-[13px] text-text truncate group-hover:opacity-100 opacity-90">
          <span className="font-medium">{sender}</span>
          <span className="opacity-60"> · {msg.subject}</span>
        </p>
        <p className="text-[11px] opacity-45 text-text truncate">
          {formatRelativeDate(msg.date)}
          <span className="opacity-60">
            {" · "}
            {labelByEmail.get(msg.accountEmail) || msg.accountEmail}
          </span>
        </p>
      </div>
    </a>
  );
}

export default function GmailCard() {
  const [data, setData] = useState<GmailInboxResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/gmail/inbox", { cache: "no-store" });
      const json: GmailInboxResponse = await res.json();
      setData(json);
    } catch {
      setData({ accounts: [], messages: [], error: "fetch_failed" });
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const accounts = data?.accounts || [];
  const messages = data?.messages || [];
  const colorByEmail = new Map(accounts.map((a, i) => [a.email, colorFor(i)]));
  const labelByEmail = new Map(accounts.map((a) => [a.email, a.label]));

  // Not-connected state
  if (!loading && accounts.length === 0) {
    return (
      <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.1em] mb-3"
          style={{ color: "#F08060" }}
        >
          Gmail
        </p>
        <p className="text-[14px] text-text mb-1">Not connected</p>
        <p className="text-[12px] opacity-45 text-text mb-4">
          Connect a Google account to see unread inbox here.
        </p>
        <a
          href="/api/auth/google/start"
          className="inline-block px-4 py-2 text-[12px] font-medium rounded-[10px] border border-white/20 text-text hover:bg-white/5 transition-colors"
        >
          Connect Gmail
        </a>
      </div>
    );
  }

  // Reconnect prompt: at least one account needs the new gmail scope.
  const anyNeedsReconnect = accounts.some((a) => a.needsReconnect);

  const totalUnread = accounts.reduce((s, a) => s + (a.totalUnread || 0), 0);
  const visibleMessages = expanded ? messages : messages.slice(0, 4);

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <div className="flex items-center justify-between mb-3">
        <p
          className="text-[11px] font-semibold uppercase tracking-[0.1em]"
          style={{ color: "#F08060" }}
        >
          Gmail{totalUnread > 0 ? ` · ${totalUnread} unread` : ""}
        </p>
        <a
          href="https://mail.google.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] uppercase tracking-[0.1em] opacity-40 hover:opacity-70 transition-opacity"
        >
          Open
        </a>
      </div>

      {anyNeedsReconnect && (
        <div className="mb-3 p-2.5 rounded-[10px] bg-white/5 border border-white/8">
          <p className="text-[11px] text-text opacity-70 mb-2">
            Gmail access needs to be re-granted. Reconnect your Google account:
          </p>
          <a
            href="/api/auth/google/start"
            className="inline-block px-3 py-1.5 text-[11px] font-medium rounded-[8px] border border-white/20 text-text hover:bg-white/10 transition-colors"
          >
            Reconnect Google
          </a>
        </div>
      )}

      {loading ? (
        <p className="text-[14px] opacity-45 text-text">Loading...</p>
      ) : messages.length === 0 ? (
        <p className="text-[14px] opacity-60 text-text">
          {anyNeedsReconnect ? "Waiting for access." : "Inbox zero."}
        </p>
      ) : (
        <div className="space-y-3">
          {visibleMessages.map((msg) => (
            <MessageRow
              key={`${msg.accountEmail}-${msg.id}`}
              msg={msg}
              labelByEmail={labelByEmail}
              colorByEmail={colorByEmail}
            />
          ))}
        </div>
      )}

      {!loading && messages.length > 4 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="mt-3 text-[11px] uppercase tracking-[0.1em] opacity-45 hover:opacity-80 transition-opacity"
        >
          {expanded ? "Show fewer" : `Show all (${messages.length})`}
        </button>
      )}
    </div>
  );
}

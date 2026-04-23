"use client";

import { useEffect, useState } from "react";
import type { GmailInboxResponse, GmailMessage } from "@/app/api/gmail/inbox/route";
import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

const FAINT = `1px solid ${COLORS.blue}`;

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
  isLast,
}: {
  msg: GmailMessage;
  labelByEmail: Map<string, string>;
  isLast: boolean;
}) {
  const sender = msg.fromName || msg.from;
  return (
    <a
      href={msg.permalink}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        display: "block",
        padding: "10px 0",
        borderBottom: isLast ? "none" : FAINT,
        color: COLORS.blue,
        textDecoration: "none",
      }}
    >
      <p
        style={{
          fontSize: RAMP.body,
          margin: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          color: COLORS.blue,
        }}
      >
        <span style={{ fontWeight: 500 }}>{sender}</span>
        <span> · {msg.subject}</span>
      </p>
      <p
        style={{
          fontSize: RAMP.caption,
          margin: "2px 0 0",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          color: COLORS.blue,
        }}
      >
        {formatRelativeDate(msg.date)}
        {" · "}
        {labelByEmail.get(msg.accountEmail) || msg.accountEmail}
      </p>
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
  const labelByEmail = new Map(accounts.map((a) => [a.email, a.label]));

  const wrap: React.CSSProperties = { padding: "24px 0", color: COLORS.blue };

  if (!loading && accounts.length === 0) {
    return (
      <div style={wrap}>
        <EditorialLabel>Gmail</EditorialLabel>
        <p style={{ fontSize: RAMP.body, fontWeight: 500, margin: "8px 0 4px" }}>Not connected</p>
        <p style={{ fontSize: RAMP.caption, margin: "0 0 12px", maxWidth: 320 }}>
          Connect a Google account to see unread inbox here.
        </p>
        <a
          href="/api/auth/google/start"
          style={{
            display: "inline-block",
            padding: "8px 14px",
            fontSize: RAMP.caption,
            fontWeight: 500,
            border: `1px solid ${COLORS.blue}`,
            color: COLORS.blue,
            textDecoration: "none",
          }}
        >
          Connect Gmail
        </a>
      </div>
    );
  }

  const anyNeedsReconnect = accounts.some((a) => a.needsReconnect);
  const totalUnread = accounts.reduce((s, a) => s + (a.totalUnread || 0), 0);
  const visibleMessages = expanded ? messages : messages.slice(0, 4);

  return (
    <div style={wrap}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
        <EditorialLabel>
          Gmail{totalUnread > 0 ? ` · ${totalUnread} unread` : ""}
        </EditorialLabel>
        <a
          href="https://mail.google.com"
          target="_blank"
          rel="noopener noreferrer"
          style={{
            fontSize: RAMP.caption,
            fontWeight: 500,
            color: COLORS.blue,
            textDecoration: "none",
          }}
        >
          Open
        </a>
      </div>

      {anyNeedsReconnect && (
        <div
          style={{
            marginTop: 12,
            padding: "10px 12px",
            border: `1px solid ${COLORS.blue}`,
            fontSize: RAMP.caption,
            color: COLORS.blue,
          }}
        >
          <p style={{ margin: "0 0 8px" }}>Gmail access needs to be re-granted. Reconnect your Google account:</p>
          <a
            href="/api/auth/google/start"
            style={{
              display: "inline-block",
              padding: "6px 12px",
              fontSize: RAMP.caption,
              fontWeight: 500,
              border: `1px solid ${COLORS.blue}`,
              color: COLORS.blue,
              textDecoration: "none",
            }}
          >
            Reconnect Google
          </a>
        </div>
      )}

      {loading ? (
        <p style={{ fontSize: RAMP.body, fontWeight: 500, margin: "8px 0 0" }}>Loading…</p>
      ) : messages.length === 0 ? (
        <p style={{ fontSize: RAMP.body, fontWeight: 500, margin: "8px 0 0" }}>
          {anyNeedsReconnect ? "Waiting for access." : "Inbox zero."}
        </p>
      ) : (
        <div style={{ marginTop: 8 }}>
          {visibleMessages.map((msg, i) => (
            <MessageRow
              key={`${msg.accountEmail}-${msg.id}`}
              msg={msg}
              labelByEmail={labelByEmail}
              isLast={i === visibleMessages.length - 1}
            />
          ))}
        </div>
      )}

      {!loading && messages.length > 4 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          style={{
            marginTop: 12,
            fontSize: RAMP.caption,
            color: COLORS.blue,
            background: "transparent",
            border: "none",
            padding: 0,
            cursor: "pointer",
          }}
        >
          {expanded ? "Show fewer" : `Show all (${messages.length})`}
        </button>
      )}
    </div>
  );
}

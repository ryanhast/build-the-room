"use client";

import { COLORS, RAMP } from "@/lib/type-scale";
import EditorialLabel from "@/components/editorial/EditorialLabel";

export default function ConnectAccountCard({
  service,
  description,
}: {
  service: "gmail" | "calendar";
  description?: string;
}) {
  const label = service === "gmail" ? "Gmail" : "Calendar";

  return (
    <div style={{ padding: "24px 0", color: COLORS.blue }}>
      <EditorialLabel>{label}</EditorialLabel>
      <p style={{ fontSize: RAMP.md, margin: "8px 0 4px" }}>Not connected</p>
      <p style={{ fontSize: RAMP.xs, opacity: 0.6, margin: "0 0 12px", maxWidth: 320 }}>
        {description || `Connect ${label} to see unread emails and events here.`}
      </p>
      <button
        disabled
        title="OAuth setup coming soon"
        style={{
          fontSize: RAMP.xs,
          fontWeight: 500,
          padding: "8px 14px",
          border: `1px solid ${COLORS.blue}`,
          color: COLORS.blue,
          background: "transparent",
          opacity: 0.4,
          cursor: "not-allowed",
        }}
      >
        Connect {label}
      </button>
    </div>
  );
}

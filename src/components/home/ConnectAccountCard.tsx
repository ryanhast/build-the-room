"use client";

export default function ConnectAccountCard({
  service,
  description,
}: {
  service: "gmail" | "calendar";
  description?: string;
}) {
  const label = service === "gmail" ? "Gmail" : "Calendar";
  const accent = service === "gmail" ? "#EA4335" : "#4285F4";

  return (
    <div className="rounded-[20px] p-5 bg-[#1a1a1a]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] mb-3" style={{ color: accent }}>
        {label}
      </p>
      <p className="text-[14px] text-text mb-1">Not connected</p>
      <p className="text-[12px] opacity-45 text-text mb-4">
        {description || `Connect ${label} to see unread emails and events here.`}
      </p>
      <button
        disabled
        className="px-4 py-2 text-[12px] font-medium rounded-[10px] border border-white/15 text-text opacity-40 cursor-not-allowed"
        title="OAuth setup coming soon"
      >
        Connect {label}
      </button>
    </div>
  );
}

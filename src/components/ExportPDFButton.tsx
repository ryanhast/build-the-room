"use client";

import { useState } from "react";
import type { Goal } from "@/lib/types";
import type { GoalMetrics } from "@/lib/metrics";
import type { ReportPeriod } from "@/lib/dates";

interface Props {
  goals: Goal[];
  metricsByGoal: Record<string, GoalMetrics>;
  synthesesByGoal: Record<string, string>;
  period: ReportPeriod;
  periodLabel: string;
}

export default function ExportPDFButton({
  goals,
  metricsByGoal,
  synthesesByGoal,
  periodLabel,
}: Props) {
  const [generating, setGenerating] = useState(false);

  async function handleExport() {
    if (generating || goals.length === 0) return;
    setGenerating(true);
    try {
      // Dynamic import to avoid SSR issues
      const [{ pdf }, { default: ReportPDF }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./ReportPDF"),
      ]);

      const doc = (
        <ReportPDF
          goals={goals}
          metricsByGoal={metricsByGoal}
          synthesesByGoal={synthesesByGoal}
          periodLabel={periodLabel}
        />
      );

      const blob = await pdf(doc).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `build-the-room-${periodLabel}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("PDF export failed:", err);
      alert("PDF export failed. Check console.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <button
      onClick={handleExport}
      disabled={generating || goals.length === 0}
      className="py-2 px-4 text-[13px] rounded-[10px] bg-white text-[#1a1a1a] font-medium disabled:opacity-30 hover:opacity-85 transition-opacity"
    >
      {generating ? "Exporting..." : "Export PDF"}
    </button>
  );
}

"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase";
import type { Report } from "@/lib/types";

type ReportType = "weekly" | "monthly" | "quarterly" | "yearly";

export default function Reports({ userId }: { userId: string }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [selectedType, setSelectedType] = useState<ReportType>("weekly");
  const [generating, setGenerating] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const supabase = createClient();

  useEffect(() => {
    supabase
      .from("reports")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .then(({ data }: any) => {
        if (data) setReports(data);
      });
  }, [supabase, userId]);

  async function generate() {
    setGenerating(true);
    setError("");

    try {
      const res = await fetch("/api/reports/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: selectedType }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to generate report");
      }

      const report = await res.json();
      setReports((prev) => [report, ...prev]);
      setExpandedId(report.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  }

  const types: ReportType[] = ["weekly", "monthly", "quarterly", "yearly"];

  return (
    <div>
      <h2 className="font-serif text-2xl mb-6">Reports</h2>

      <div className="flex gap-2 mb-4">
        {types.map((type) => (
          <button
            key={type}
            onClick={() => setSelectedType(type)}
            className={`px-3 py-1.5 text-xs font-medium transition-colors duration-150 ${
              selectedType === type
                ? "text-accent bg-accent-bg"
                : "text-dim hover:text-text"
            }`}
          >
            {type}
          </button>
        ))}
      </div>

      <button
        onClick={generate}
        disabled={generating}
        className="bg-accent text-bg px-4 py-3 text-sm font-medium transition-opacity duration-150 hover:opacity-80 disabled:opacity-30 mb-6"
      >
        {generating ? "Generating..." : `Generate ${selectedType} report`}
      </button>

      {error && <p className="text-red-400 text-xs mb-4">{error}</p>}

      <div className="space-y-4">
        {reports.map((report) => (
          <div key={report.id} className="border-b border-border pb-3">
            <button
              onClick={() =>
                setExpandedId(expandedId === report.id ? null : report.id)
              }
              className="w-full text-left"
            >
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-text">
                  {report.report_type} / {report.period_label}
                </span>
                <span className="text-xs text-dim">
                  {new Date(report.created_at).toLocaleDateString()}
                </span>
              </div>
            </button>

            {expandedId === report.id && (
              <div className="mt-3">
                {report.ai_synthesis && (
                  <div className="text-sm text-text whitespace-pre-wrap leading-relaxed">
                    {report.ai_synthesis}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {reports.length === 0 && (
          <p className="text-sm text-dim">No reports yet.</p>
        )}
      </div>
    </div>
  );
}

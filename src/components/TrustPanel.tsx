"use client";

import { useState } from "react";
import { ShieldCheck, PlayCircle, Check, X } from "lucide-react";
import { UITranslations } from "@/lib/i18n/translations";
import { EvaluationMetrics } from "@/lib/triage/evaluator";

interface TrustPanelProps {
  t: UITranslations;
}

export default function TrustPanel({ t }: TrustPanelProps) {
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState<EvaluationMetrics | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const runEvaluation = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useFallbackOnly: true }),
      });
      if (res.ok) {
        const data = (await res.json()) as EvaluationMetrics;
        setMetrics(data);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#151518] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-base font-medium text-[#f4f4f6] flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
          {t.trustPanelTitle}
        </h3>
        <button
          type="button"
          onClick={runEvaluation}
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50 transition-colors"
        >
          <PlayCircle className="h-4 w-4" strokeWidth={1.5} />
          {loading ? t.runningEvalBtn : t.runEvalBtn}
        </button>
      </div>

      <p className="text-sm text-[#a1a1aa] leading-relaxed">{t.evalHint}</p>

      {metrics && (
        <div className="space-y-3 pt-1">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-blue-500/20 bg-[#0d0d0f] p-3">
              <div className="text-sm text-[#a1a1aa]">
                {t.extractionAccuracy}
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-blue-300">
                {metrics.extraction_accuracy_pct}%
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[#0d0d0f] p-3">
              <div className="text-sm text-[#a1a1aa]">
                {t.hallucinationRate}
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-emerald-400">
                {metrics.hallucination_rate_pct}%
              </div>
            </div>
            <div className="rounded-lg border border-blue-500/20 bg-[#0d0d0f] p-3">
              <div className="text-sm text-[#a1a1aa]">
                {t.duplicateMergePrecision}
              </div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-blue-300">
                {metrics.duplicate_merge_precision_pct}%
              </div>
            </div>
            <div className="rounded-lg border border-emerald-500/20 bg-[#0d0d0f] p-3">
              <div className="text-sm text-[#a1a1aa]">{t.piiRedaction}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-emerald-400">
                {metrics.pii_redaction_pct}%
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowDetails((prev) => !prev)}
            className="text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
          >
            {showDetails ? "Hide" : "Show"} {metrics.total_samples}-sample
            details
          </button>

          {showDetails && (
            <div className="max-h-52 overflow-y-auto rounded-lg border border-white/[0.06] bg-[#0d0d0f] divide-y divide-white/[0.06]">
              {metrics.details.map((row) => (
                <div
                  key={row.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm tabular-nums"
                >
                  <span className="text-[#71717a]">{row.id}</span>
                  <span className="text-[#a1a1aa] truncate">
                    {row.actualUrgency} &middot;{" "}
                    {row.actualLocation ?? "null"}
                  </span>
                  {row.passed ? (
                    <Check
                      className="h-4 w-4 text-emerald-400 shrink-0"
                      strokeWidth={1.5}
                    />
                  ) : (
                    <X
                      className="h-4 w-4 text-red-400 shrink-0"
                      strokeWidth={1.5}
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

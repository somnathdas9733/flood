"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertOctagon,
  Globe,
  ListFilter,
  Map as MapIcon,
  MessageSquarePlus,
} from "lucide-react";
import { TRANSLATIONS, UILanguage } from "@/lib/i18n/translations";
import { TriageIncident, TriageResponseBody } from "@/lib/triage/types";
import { sortQueueByUrgency } from "@/lib/triage/deduper";
import IngestionPanel from "./IngestionPanel";
import IncidentCard from "./IncidentCard";
import TrustPanel from "./TrustPanel";

const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="h-80 w-full rounded-lg border border-white/[0.08] bg-[#0d0d0f] flex items-center justify-center text-xs text-[#71717a]">
      Loading OpenStreetMap
    </div>
  ),
});

type FilterTab = "all" | "critical" | "needs_verification" | "confirmed";

export default function ControlRoomDashboard() {
  const [lang, setLang] = useState<UILanguage>("en");
  const t = TRANSLATIONS[lang];

  const [queue, setQueue] = useState<TriageIncident[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function pollIncidents() {
      try {
        const res = await fetch("/api/incidents", { cache: "no-store" });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as { incidents?: TriageIncident[] };
        if (Array.isArray(data.incidents)) {
          setQueue(sortQueueByUrgency(data.incidents));
        }
      } catch {
        // Ignore transient polling errors
      }
    }

    void pollIncidents();
    const pollTimer = setInterval(() => {
      void pollIncidents();
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(pollTimer);
    };
  }, []);

  const patchIncidentOnServer = useCallback(
    async (id: string, updates: Record<string, unknown>) => {
      const res = await fetch(`/api/incidents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!res.ok) {
        throw new Error(`PATCH /api/incidents/${id} failed (${res.status})`);
      }
    },
    []
  );

  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const submitMessages = useCallback(async (messages: string[]) => {
    setIsProcessing(true);
    setErrorBanner(null);
    try {
      const res = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
        }),
      });
      if (!res.ok) {
        throw new Error(`Triage API returned ${res.status}`);
      }
      const data = (await res.json()) as TriageResponseBody;
      setQueue(sortQueueByUrgency(data.incidents));
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : "Failed to process messages"
      );
    } finally {
      setIsProcessing(false);
    }
  }, []);

  const replaceIncidentInQueue = useCallback(
    (id: string, next: TriageIncident | null) => {
      setQueue((prev) =>
        sortQueueByUrgency(
          next === null
            ? prev.filter((inc) => inc.id !== id)
            : prev.map((inc) => (inc.id === id ? next : inc))
        )
      );
    },
    []
  );

  const handleConfirm = async (id: string) => {
    const target = queue.find((inc) => inc.id === id);
    if (!target) return;
    replaceIncidentInQueue(id, {
      ...target,
      status: "confirmed",
      needs_human_verification: false,
      updated_at: new Date().toISOString(),
    });
    try {
      await patchIncidentOnServer(id, {
        status: "confirmed",
        needs_human_verification: false,
      });
    } catch (err) {
      console.error(err);
      replaceIncidentInQueue(id, target);
    }
  };

  const handleReject = async (id: string) => {
    const target = queue.find((inc) => inc.id === id);
    if (!target) return;
    replaceIncidentInQueue(id, {
      ...target,
      status: "rejected",
      updated_at: new Date().toISOString(),
    });
    try {
      await patchIncidentOnServer(id, { status: "rejected" });
    } catch (err) {
      console.error(err);
      replaceIncidentInQueue(id, target);
    }
  };

  const handleSaveEdit = async (
    id: string,
    updates: Partial<
      Pick<
        TriageIncident,
        "location" | "lat" | "lng" | "urgency" | "people_count" | "injuries"
      >
    >
  ) => {
    const target = queue.find((inc) => inc.id === id);
    if (!target) return;
    const nextLocation =
      updates.location !== undefined ? updates.location : target.location;
    const needsVerification =
      nextLocation === null || target.confidence < 0.7;

    replaceIncidentInQueue(id, {
      ...target,
      ...updates,
      needs_human_verification: needsVerification,
      updated_at: new Date().toISOString(),
    });
    try {
      await patchIncidentOnServer(id, {
        ...updates,
        needs_human_verification: needsVerification,
      });
    } catch (err) {
      console.error(err);
      replaceIncidentInQueue(id, target);
    }
  };

  const counts = useMemo(() => {
    return {
      all: queue.length,
      critical: queue.filter((i) => i.urgency === "Critical").length,
      needs_verification: queue.filter(
        (i) =>
          i.needs_human_verification &&
          i.status !== "confirmed" &&
          i.status !== "rejected"
      ).length,
      confirmed: queue.filter((i) => i.status === "confirmed").length,
    };
  }, [queue]);

  const filteredQueue = useMemo(() => {
    switch (activeTab) {
      case "critical":
        return queue.filter((i) => i.urgency === "Critical");
      case "needs_verification":
        return queue.filter(
          (i) =>
            i.needs_human_verification &&
            i.status !== "confirmed" &&
            i.status !== "rejected"
        );
      case "confirmed":
        return queue.filter((i) => i.status === "confirmed");
      default:
        return queue;
    }
  }, [queue, activeTab]);

  const confirmedMappedCount = useMemo(
    () =>
      queue.filter(
        (i) =>
          i.status === "confirmed" &&
          i.location !== null &&
          i.lat !== null &&
          i.lng !== null
      ).length,
    [queue]
  );

  return (
    <div className="min-h-screen bg-[#0d0d0f] text-[#f4f4f6] flex flex-col">
      {/* Prototype Notice Bar */}
      <div className="border-b border-amber-500/30 bg-amber-500/15 px-4 py-2.5 text-sm font-medium text-amber-200 flex items-center justify-center gap-2.5">
        <span className="h-2 w-2 rounded-full bg-amber-400 shrink-0" />
        <span>{t.disclaimerBanner}</span>
      </div>

      {/* Control-Room Header */}
      <header className="border-b border-white/[0.08] bg-[#111113] px-4 sm:px-6 py-3.5">
        <div className="mx-auto max-w-[1560px] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-red-500/30 bg-red-500/15 text-red-400">
              <AlertOctagon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-[#f4f4f6]">
                {t.appName}
              </h1>
              <p className="text-sm text-[#a1a1aa]">{t.appSubtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/report"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-600/15 px-3.5 text-sm font-medium text-blue-200 hover:bg-blue-600/25 transition-colors"
            >
              <MessageSquarePlus className="h-4 w-4 text-blue-300" strokeWidth={1.5} />
              {t.citizenPortalLink}
            </Link>

            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
              <div className="inline-flex h-9 items-center rounded-lg border border-white/[0.08] bg-[#151518] p-0.5">
                {(
                  [
                    { code: "en", label: "English" },
                    { code: "hi", label: "हिंदी" },
                    { code: "bn", label: "বাংলা" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLang(item.code)}
                    className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${
                      lang === item.code
                        ? "bg-blue-600 text-white"
                        : "text-[#a1a1aa] hover:text-[#f4f4f6]"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </header>

      {errorBanner && (
        <div className="mx-auto mt-4 max-w-[1560px] px-4 sm:px-6 w-full">
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs text-red-300">
            {errorBanner}
          </div>
        </div>
      )}

      {/* 3-Column Responsive Control-Room Layout */}
      <main className="mx-auto w-full max-w-[1560px] flex-1 p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Ingestion (3 cols) */}
        <div className="lg:col-span-3 space-y-4">
          <IngestionPanel
            t={t}
            isProcessing={isProcessing}
            onSubmitMessages={submitMessages}
            onClearQueue={async () => {
              try {
                const res = await fetch("/api/incidents", { method: "DELETE" });
                if (!res.ok) {
                  throw new Error(`DELETE /api/incidents failed (${res.status})`);
                }
                setQueue([]);
              } catch (err) {
                console.error(err);
                setErrorBanner("Failed to clear the queue. Please retry.");
              }
            }}
          />
        </div>

        {/* Center Column: Ranked Action Queue (5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#151518] px-4 py-3">
            <h2 className="text-base font-medium text-[#f4f4f6] flex items-center gap-2">
              <ListFilter className="h-4 w-4 text-blue-400" strokeWidth={1.5} />
              {t.queueTitle}
            </h2>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: t.tabAll, count: counts.all },
                  { id: "critical", label: t.tabCritical, count: counts.critical },
                  {
                    id: "needs_verification",
                    label: t.tabNeedsVerification,
                    count: counts.needs_verification,
                  },
                  {
                    id: "confirmed",
                    label: t.tabConfirmed,
                    count: counts.confirmed,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`h-8 rounded-md px-3 text-sm font-medium tabular-nums transition-colors ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white"
                      : "bg-[#1c1c20] text-[#a1a1aa] hover:text-[#f4f4f6]"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {filteredQueue.length === 0 ? (
            <div className="rounded-xl border border-white/[0.08] bg-[#151518] p-8 text-center">
              <p className="text-base font-medium text-[#f4f4f6]">
                {t.emptyQueueTitle}
              </p>
              <p className="mt-2 text-sm text-[#a1a1aa] max-w-md mx-auto leading-relaxed">
                {t.emptyQueueDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredQueue.map((incident) => (
                <IncidentCard
                  key={incident.id}
                  incident={incident}
                  t={t}
                  onConfirm={handleConfirm}
                  onReject={handleReject}
                  onSaveEdit={handleSaveEdit}
                />
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Live Map & Trust Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <section className="rounded-xl border border-white/[0.08] bg-[#151518] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-medium text-[#f4f4f6] flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
                {t.mapTitle}
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-sm text-emerald-300 tabular-nums">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {t.mapPinnedCount}: {confirmedMappedCount}
              </span>
            </div>
            <p className="text-sm text-[#a1a1aa]">{t.mapRuleHint}</p>
            <LeafletMap incidents={queue} />
          </section>

          <TrustPanel t={t} />
        </div>
      </main>
    </div>
  );
}

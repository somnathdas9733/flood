"use client";

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  MapPin,
  MapPinOff,
  ShieldAlert,
  Users,
  XCircle,
  HeartPulse,
  Layers,
} from "lucide-react";
import { TriageIncident, UrgencyLevel } from "@/lib/triage/types";
import { UITranslations } from "@/lib/i18n/translations";
import { KNOWN_LANDMARKS } from "@/lib/triage/fallback";

interface IncidentCardProps {
  incident: TriageIncident;
  t: UITranslations;
  onConfirm: (id: string) => void;
  onReject: (id: string) => void;
  onSaveEdit: (
    id: string,
    updates: Partial<
      Pick<
        TriageIncident,
        "location" | "lat" | "lng" | "urgency" | "people_count" | "injuries"
      >
    >
  ) => void;
}

const URGENCY_STYLES: Record<UrgencyLevel, string> = {
  Critical: "bg-red-500/10 text-red-300 border-red-500/30",
  High: "bg-orange-500/10 text-orange-300 border-orange-500/30",
  Medium: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  Low: "bg-[#1c1c20] text-[#a1a1aa] border-white/[0.08]",
};

export default function IncidentCard({
  incident,
  t,
  onConfirm,
  onReject,
  onSaveEdit,
}: IncidentCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [locationInput, setLocationInput] = useState(incident.location ?? "");
  const [urgencyInput, setUrgencyInput] = useState<UrgencyLevel>(incident.urgency);
  const [peopleInput, setPeopleInput] = useState(
    incident.people_count !== null ? String(incident.people_count) : ""
  );
  const [injuriesInput, setInjuriesInput] = useState(incident.injuries ?? "");

  const handleSave = () => {
    const trimmedLoc = locationInput.trim();
    const matchedLandmark = KNOWN_LANDMARKS.find(
      (lm) =>
        lm.name.toLowerCase() === trimmedLoc.toLowerCase() ||
        lm.aliases.some((a) => trimmedLoc.toLowerCase().includes(a))
    );

    const parsedPeople = parseInt(peopleInput, 10);

    onSaveEdit(incident.id, {
      location: trimmedLoc.length > 0 ? trimmedLoc : null,
      lat:
        trimmedLoc.length > 0
          ? matchedLandmark?.lat ?? incident.lat ?? 22.5726
          : null,
      lng:
        trimmedLoc.length > 0
          ? matchedLandmark?.lng ?? incident.lng ?? 88.3639
          : null,
      urgency: urgencyInput,
      people_count:
        !Number.isNaN(parsedPeople) && parsedPeople > 0 ? parsedPeople : null,
      injuries: injuriesInput.trim().length > 0 ? injuriesInput.trim() : null,
    });
    setIsEditing(false);
  };

  const confidencePct = Math.round(incident.confidence * 100);
  const isConfirmed = incident.status === "confirmed";
  const isRejected = incident.status === "rejected";

  const leftBorderAccent = isConfirmed
    ? "border-l-4 border-l-emerald-500"
    : isRejected
    ? "border-l-4 border-l-zinc-700"
    : incident.urgency === "Critical"
    ? "border-l-4 border-l-red-500"
    : incident.urgency === "High"
    ? "border-l-4 border-l-orange-500"
    : incident.urgency === "Medium"
    ? "border-l-4 border-l-amber-400"
    : "border-l-4 border-l-blue-500";

  return (
    <article
      className={`rounded-xl border p-4 transition-colors ${leftBorderAccent} ${
        isConfirmed
          ? "border-emerald-500/30 bg-[#151518]"
          : isRejected
          ? "border-white/[0.06] bg-[#111113] opacity-55"
          : "border-white/[0.08] bg-[#151518]"
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-md border px-2.5 py-0.5 text-sm font-medium ${
              URGENCY_STYLES[incident.urgency]
            }`}
          >
            {incident.urgency}
          </span>

          {incident.report_count > 1 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/30 bg-blue-500/15 px-2.5 py-0.5 text-sm font-medium text-blue-200 tabular-nums">
              <Layers className="h-4 w-4 text-blue-300" strokeWidth={1.5} />
              {incident.report_count} {t.reportsMergedLabel}
            </span>
          )}

          {incident.needs_human_verification && !isConfirmed && !isRejected && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-sm font-medium text-amber-200">
              <AlertTriangle className="h-4 w-4" strokeWidth={1.5} />
              {t.needsVerificationBadge}
            </span>
          )}

          {incident.is_fallback && (
            <span className="inline-flex items-center rounded-md border border-white/[0.08] bg-[#1c1c20] px-2 py-0.5 text-xs text-[#a1a1aa]">
              {t.fallbackBadge}
            </span>
          )}
        </div>

        <span className="text-sm text-[#a1a1aa] tabular-nums">
          {t.confidenceLabel}:{" "}
          <span
            className={
              confidencePct < 70
                ? "font-medium text-amber-300"
                : "font-medium text-emerald-300"
            }
          >
            {confidencePct}%
          </span>
        </span>
      </div>

      {/* Location & Key Facts */}
      {!isEditing ? (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-3 text-base">
            {incident.location ? (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#f4f4f6]">
                <MapPin className="h-4 w-4 text-blue-400 shrink-0" strokeWidth={1.5} />
                {incident.location}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-sm font-medium text-amber-200">
                <MapPinOff className="h-4 w-4" strokeWidth={1.5} />
                {t.locationUnknown}
              </span>
            )}

            {incident.people_count !== null && (
              <span className="inline-flex items-center gap-1.5 text-sm text-[#a1a1aa] tabular-nums">
                <Users className="h-4 w-4" strokeWidth={1.5} />
                {t.headcountLabel}:{" "}
                <span className="font-medium text-[#f4f4f6]">
                  {incident.people_count}
                </span>
              </span>
            )}

            {incident.injuries && (
              <span className="inline-flex items-center gap-1.5 text-sm text-red-300">
                <HeartPulse className="h-4 w-4" strokeWidth={1.5} />
                {t.injuriesLabel}: {incident.injuries}
              </span>
            )}
          </div>

          {/* Masked Citizen Message */}
          <p className="mb-3 rounded-lg border border-white/[0.06] bg-[#0d0d0f] px-3.5 py-2.5 text-sm text-[#e4e4e7] leading-relaxed">
            &ldquo;{incident.masked_message}&rdquo;
          </p>

          {/* Explainable Reason */}
          <p className="mb-3 text-sm text-[#a1a1aa] leading-relaxed">
            <span className="font-medium text-[#f4f4f6]">{t.reasonLabel}:</span>{" "}
            {incident.reason}
          </p>

          {/* Suggested Teams */}
          <div className="mb-3 rounded-lg border border-white/[0.06] bg-[#0d0d0f] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-sm font-medium text-[#a1a1aa]">
                {t.suggestedTeamsLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-xs text-blue-200">
                <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
                {t.aiSuggestionBadge}
              </span>
            </div>
            <ul className="space-y-1 text-sm text-[#f4f4f6] tabular-nums">
              {incident.suggested_teams.map((team, i) => (
                <li key={i}>{team}</li>
              ))}
            </ul>
          </div>
        </>
      ) : (
        <div className="mb-3 space-y-3 rounded-lg border border-white/[0.08] bg-[#0d0d0f] p-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">
                Location (leave blank if unknown)
              </label>
              <input
                type="text"
                value={locationInput}
                onChange={(e) => setLocationInput(e.target.value)}
                placeholder="Salt Lake Sector V, Kolkata"
                className="h-8 w-full rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-xs text-[#f4f4f6] focus:border-white/25 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">
                Urgency
              </label>
              <select
                value={urgencyInput}
                onChange={(e) => setUrgencyInput(e.target.value as UrgencyLevel)}
                className="h-8 w-full rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-xs text-[#f4f4f6] focus:border-white/25 focus:outline-none"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">
                {t.headcountLabel}
              </label>
              <input
                type="number"
                min={1}
                value={peopleInput}
                onChange={(e) => setPeopleInput(e.target.value)}
                className="h-8 w-full rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-xs text-[#f4f4f6] tabular-nums focus:border-white/25 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-[#a1a1aa] mb-1">
                {t.injuriesLabel}
              </label>
              <input
                type="text"
                value={injuriesInput}
                onChange={(e) => setInjuriesInput(e.target.value)}
                className="h-8 w-full rounded-md border border-white/[0.08] bg-[#151518] px-2.5 text-xs text-[#f4f4f6] focus:border-white/25 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleSave}
              className="h-8 rounded-md bg-[#f4f4f6] px-3 text-xs font-medium text-[#0d0d0f] hover:bg-white transition-colors"
            >
              {t.saveEditBtn}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="h-8 rounded-md border border-white/[0.08] bg-[#1c1c20] px-3 text-xs font-medium text-[#a1a1aa] hover:text-[#f4f4f6] transition-colors"
            >
              {t.cancelEditBtn}
            </button>
          </div>
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06]">
        <div className="text-sm text-[#71717a] tabular-nums">
          {incident.language} &middot;{" "}
          {new Date(incident.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })}
        </div>

        <div className="flex items-center gap-2">
          {isConfirmed ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/15 px-3 text-sm font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
              {t.confirmedStatus}
            </span>
          ) : isRejected ? (
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1c1c20] px-3 text-sm font-medium text-[#71717a]">
              <XCircle className="h-4 w-4" strokeWidth={1.5} />
              {t.rejectedStatus}
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onConfirm(incident.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md bg-emerald-600 px-3.5 text-sm font-medium text-white hover:bg-emerald-500 transition-colors"
              >
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                {t.confirmBtn}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing((prev) => !prev)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/[0.08] bg-[#1c1c20] px-3 text-sm font-medium text-[#f4f4f6] hover:bg-[#242429] transition-colors"
              >
                <Edit3 className="h-4 w-4 text-[#a1a1aa]" strokeWidth={1.5} />
                {t.editBtn}
              </button>
              <button
                type="button"
                onClick={() => onReject(incident.id)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-500/30 bg-red-500/10 px-3 text-sm font-medium text-red-300 hover:bg-red-500/20 transition-colors"
              >
                <XCircle className="h-4 w-4" strokeWidth={1.5} />
                {t.rejectBtn}
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

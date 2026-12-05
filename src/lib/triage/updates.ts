import {
  TriageIncident,
  UrgencyLevel,
  VerificationStatus,
} from "./types";

export type EditableIncidentUpdates = Partial<
  Pick<
    TriageIncident,
    | "status"
    | "needs_human_verification"
    | "location"
    | "lat"
    | "lng"
    | "urgency"
    | "people_count"
    | "injuries"
  >
>;

const EDITABLE_STATUSES: readonly VerificationStatus[] = [
  "pending",
  "needs_verification",
  "confirmed",
  "rejected",
];
const EDITABLE_URGENCIES: readonly UrgencyLevel[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
];

/**
 * Extracts only operator-editable fields from an untrusted request body.
 * Everything else (id, report_count, prompt_version, timestamps, ...)
 * is ignored so a malicious or buggy client cannot corrupt incident state.
 */
export function parseEditableUpdates(body: unknown): EditableIncidentUpdates {
  if (typeof body !== "object" || body === null) return {};

  const b = body as Record<string, unknown>;
  const updates: EditableIncidentUpdates = {};

  if (
    typeof b.status === "string" &&
    (EDITABLE_STATUSES as readonly string[]).includes(b.status)
  ) {
    updates.status = b.status as VerificationStatus;
  }
  if (typeof b.needs_human_verification === "boolean") {
    updates.needs_human_verification = b.needs_human_verification;
  }
  if (typeof b.location === "string" && b.location.trim().length > 0) {
    updates.location = b.location.trim();
  }
  if (typeof b.lat === "number" && b.lat >= -90 && b.lat <= 90) {
    updates.lat = b.lat;
  }
  if (typeof b.lng === "number" && b.lng >= -180 && b.lng <= 180) {
    updates.lng = b.lng;
  }
  if (
    typeof b.urgency === "string" &&
    (EDITABLE_URGENCIES as readonly string[]).includes(b.urgency)
  ) {
    updates.urgency = b.urgency as UrgencyLevel;
  }
  if (
    typeof b.people_count === "number" &&
    Number.isInteger(b.people_count) &&
    b.people_count > 0
  ) {
    updates.people_count = b.people_count;
  }
  if (typeof b.injuries === "string" && b.injuries.trim().length > 0) {
    updates.injuries = b.injuries.trim();
  }

  return updates;
}

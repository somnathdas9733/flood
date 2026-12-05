import { TriageIncident, UrgencyLevel } from "./types";

const URGENCY_RANK: Record<UrgencyLevel, number> = {
  Critical: 4,
  High: 3,
  Medium: 2,
  Low: 1,
};

function normalizeLocation(loc: string): string {
  return loc
    .toLowerCase()
    .replace(/,\s*(kolkata|west bengal|odisha|mumbai|assam|india)/gi, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function locationsMatch(locA: string, locB: string): boolean {
  const a = normalizeLocation(locA);
  const b = normalizeLocation(locB);
  if (!a || !b) return false;
  if (a === b) return true;
  if (a.includes(b) || b.includes(a)) return true;
  return false;
}

function incidentTypesMatch(a: TriageIncident, b: TriageIncident): boolean {
  if (a.is_prank_suspected || b.is_prank_suspected) return false;

  const setA = new Set(a.resources_needed.map((r) => r.toLowerCase()));
  const setB = new Set(b.resources_needed.map((r) => r.toLowerCase()));

  for (const item of setA) {
    if (setB.has(item)) return true;
  }

  // Both are emergency flood/medical incidents at the same explicit location
  if (
    URGENCY_RANK[a.urgency] >= URGENCY_RANK.High &&
    URGENCY_RANK[b.urgency] >= URGENCY_RANK.High
  ) {
    return true;
  }

  return false;
}

export interface DedupeResult {
  queue: TriageIncident[];
  merged: boolean;
  targetIncident: TriageIncident;
}

/**
 * Stage 3: Deduper Agent
 *
 * Merges incoming report into an existing incident card ONLY IF:
 * 1. incoming.location !== null AND existing.location !== null
 * 2. Normalized locations match
 * 3. Incident types/resources match
 *
 * NEVER merges if location is null.
 */
export function mergeOrAppendIncident(
  existingQueue: TriageIncident[],
  incoming: TriageIncident
): DedupeResult {
  // Strict rule: never merge if location is null
  if (incoming.location === null) {
    return {
      queue: [...existingQueue, incoming],
      merged: false,
      targetIncident: incoming,
    };
  }

  const matchIndex = existingQueue.findIndex(
    (item) =>
      item.status !== "rejected" &&
      item.location !== null &&
      locationsMatch(item.location, incoming.location!) &&
      incidentTypesMatch(item, incoming)
  );

  if (matchIndex === -1) {
    return {
      queue: [...existingQueue, incoming],
      merged: false,
      targetIncident: incoming,
    };
  }

  const existing = existingQueue[matchIndex];
  const higherUrgency =
    URGENCY_RANK[incoming.urgency] > URGENCY_RANK[existing.urgency]
      ? incoming.urgency
      : existing.urgency;

  const mergedResources = Array.from(
    new Set([...existing.resources_needed, ...incoming.resources_needed])
  );

  const mergedTeams = Array.from(
    new Set([...existing.suggested_teams, ...incoming.suggested_teams])
  );

  const mergedPeopleCount =
    existing.people_count !== null && incoming.people_count !== null
      ? Math.max(existing.people_count, incoming.people_count)
      : existing.people_count ?? incoming.people_count;

  const updated: TriageIncident = {
    ...existing,
    urgency: higherUrgency,
    people_count: mergedPeopleCount,
    injuries: existing.injuries ?? incoming.injuries,
    resources_needed: mergedResources,
    suggested_teams: mergedTeams,
    lat: existing.lat ?? incoming.lat,
    lng: existing.lng ?? incoming.lng,
    report_count: existing.report_count + 1,
    merged_messages: [...existing.merged_messages, incoming.masked_message],
    confidence: Math.max(existing.confidence, incoming.confidence),
    updated_at: new Date().toISOString(),
  };

  const nextQueue = [...existingQueue];
  nextQueue[matchIndex] = updated;

  return {
    queue: nextQueue,
    merged: true,
    targetIncident: updated,
  };
}

export function sortQueueByUrgency(queue: TriageIncident[]): TriageIncident[] {
  return [...queue].sort((a, b) => {
    const rankDiff = URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency];
    if (rankDiff !== 0) return rankDiff;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

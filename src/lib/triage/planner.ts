import { ExtractedIncident } from "./types";

export const SUGGESTION_BADGE = "AI Suggestion Only — Human Approval Required";

/**
 * Stage 4: Planner Agent
 *
 * Suggests response teams and resources in priority order.
 * Never auto-dispatches; always labeled with SUGGESTION_BADGE.
 */
export function planSuggestedTeams(
  extracted: ExtractedIncident,
  isPrankSuspected: boolean
): string[] {
  if (isPrankSuspected) {
    return ["1. Control Room Verification Desk (Hold Dispatch)"];
  }

  const teams: string[] = [];
  const lowerResources = extracted.resources_needed.map((r) => r.toLowerCase());
  const hasWaterRescue = lowerResources.some(
    (r) => r.includes("boat") || r.includes("rescue") || r.includes("evac")
  );
  const hasMedical =
    Boolean(extracted.injuries) ||
    lowerResources.some(
      (r) =>
        r.includes("medical") ||
        r.includes("ambulance") ||
        r.includes("doctor") ||
        r.includes("first aid")
    );
  const hasPowerHazard = lowerResources.some(
    (r) => r.includes("power") || r.includes("electric") || r.includes("wire")
  );
  const hasRelief = lowerResources.some(
    (r) =>
      r.includes("food") ||
      r.includes("water") ||
      r.includes("ration") ||
      r.includes("shelter")
  );

  if (extracted.urgency === "Critical" || hasWaterRescue) {
    teams.push("NDRF / SDRF Rescue Boat Unit");
  }

  if (hasMedical || extracted.urgency === "Critical") {
    teams.push("108 Emergency Ambulance & Paramedic Team");
  }

  if (hasPowerHazard) {
    teams.push("State Electricity Utility Isolation Crew");
  }

  if (hasRelief || extracted.urgency === "High") {
    teams.push("District Flood Relief & Shelter Logistics");
  }

  if (teams.length === 0) {
    teams.push("Local Ward Civil Defense Patrol");
  }

  return teams.map((team, idx) => `${idx + 1}. ${team}`);
}

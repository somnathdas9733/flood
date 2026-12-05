import crypto from "crypto";
import { sanitizeAndMaskPII } from "./sanitizer";
import { extractIncidentWithGemini } from "./extractor";
import { mergeOrAppendIncident, sortQueueByUrgency } from "./deduper";
import { planSuggestedTeams, SUGGESTION_BADGE } from "./planner";
import { auditIncident } from "./auditor";
import { PROMPT_VERSION } from "./prompts";
import { TriageIncident, TriageResponseBody } from "./types";

export interface PipelineOptions {
  forceFallback?: boolean;
  timeoutMs?: number;
}

export async function processTriageBatch(
  rawMessages: string[],
  existingQueue: TriageIncident[] = [],
  options?: PipelineOptions
): Promise<TriageResponseBody> {
  let queue = [...existingQueue];
  let processedCount = 0;
  let mergedCount = 0;
  let fallbackCount = 0;

  for (const raw of rawMessages) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // Stage 1: PII Masker & XSS Sanitizer
    const { sanitized } = sanitizeAndMaskPII(trimmed);
    if (!sanitized) continue;

    // Stage 2: Extractor Agent (with Stage 5b Graceful Fallback on error/timeout)
    const { extracted, isFallback, isPrankSuspected } =
      await extractIncidentWithGemini(sanitized, options);

    if (isFallback) {
      fallbackCount += 1;
    }

    // Stage 4: Planner Agent
    const suggestedTeams = planSuggestedTeams(extracted, isPrankSuspected);

    // Stage 5a: Auditor Agent
    const audit = auditIncident(extracted, { isPrankSuspected, isFallback });

    const now = new Date().toISOString();
    const candidate: TriageIncident = {
      id: crypto.randomUUID(),
      raw_message: sanitized, // Never store unmasked PII/XSS in UI cards
      masked_message: sanitized,
      ...extracted,
      report_count: 1,
      merged_messages: [sanitized],
      suggested_teams: suggestedTeams,
      suggestion_badge: SUGGESTION_BADGE,
      needs_human_verification: audit.needsHumanVerification,
      verification_reasons: audit.verificationReasons,
      status: audit.status,
      is_fallback: isFallback,
      is_prank_suspected: isPrankSuspected,
      prompt_version: PROMPT_VERSION,
      created_at: now,
      updated_at: now,
    };

    // Stage 3: Deduper Agent
    const dedupe = mergeOrAppendIncident(queue, candidate);
    queue = dedupe.queue;
    if (dedupe.merged) {
      mergedCount += 1;
    }
    processedCount += 1;
  }

  return {
    incidents: sortQueueByUrgency(queue),
    processed_count: processedCount,
    merged_count: mergedCount,
    fallback_count: fallbackCount,
    prompt_version: PROMPT_VERSION,
  };
}

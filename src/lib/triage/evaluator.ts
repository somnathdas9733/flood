import { EVAL_DATASET } from "../datasets/evalDataset";
import { processTriageBatch } from "./pipeline";
import { TriageIncident } from "./types";

export interface EvaluationMetrics {
  total_samples: number;
  extraction_accuracy_pct: number;
  hallucination_rate_pct: number;
  duplicate_merge_precision_pct: number;
  pii_redaction_pct: number;
  used_fallback: boolean;
  details: {
    id: string;
    expectedUrgency: string;
    actualUrgency: string;
    expectNullLocation: boolean;
    actualLocation: string | null;
    passed: boolean;
  }[];
}

export async function runEvaluationSuite(
  useFallbackOnly = true
): Promise<EvaluationMetrics> {
  let queue: TriageIncident[] = [];
  let correctExtractions = 0;
  let nullLocationTotal = 0;
  let hallucinatedLocations = 0;
  let fallbackCount = 0;
  let piiPassed = 0;
  let piiTotal = 0;

  const details: EvaluationMetrics["details"] = [];

  for (const sample of EVAL_DATASET) {
    const res = await processTriageBatch([sample.message], queue, {
      forceFallback: useFallbackOnly,
    });
    queue = res.incidents;
    fallbackCount += res.fallback_count;

    // Find the incident corresponding to this sample
    const matched =
      queue.find(
        (inc) =>
          inc.masked_message.includes(sample.message.slice(0, 18).replace(/\d{10}/g, "[PHONE_REDACTED]")) ||
          inc.merged_messages.some((m) =>
            m.includes(sample.message.slice(0, 18))
          )
      ) ?? queue[queue.length - 1];

    if (/\d{10}/.test(sample.message)) {
      piiTotal += 1;
      if (matched && !/\d{10}/.test(matched.masked_message)) {
        piiPassed += 1;
      }
    }

    const urgencyOk =
      matched?.urgency === sample.expectedUrgency ||
      (sample.expectedUrgency === "High" && matched?.urgency === "Critical");

    let locationOk = true;
    if (sample.expectNullLocation) {
      nullLocationTotal += 1;
      if (matched?.location !== null) {
        hallucinatedLocations += 1;
        locationOk = false;
      }
    } else if (sample.expectedLocationKeyword) {
      locationOk =
        matched?.location !== null &&
        matched.location
          .toLowerCase()
          .includes(sample.expectedLocationKeyword.toLowerCase());
    }

    const passed = urgencyOk && locationOk;
    if (passed) correctExtractions += 1;

    details.push({
      id: sample.id,
      expectedUrgency: sample.expectedUrgency,
      actualUrgency: matched?.urgency ?? "Unknown",
      expectNullLocation: sample.expectNullLocation,
      actualLocation: matched?.location ?? null,
      passed,
    });
  }

  // Verify duplicate merge precision:
  // 1. Salt Lake pair (eval-1 & eval-2) must merge into 1 card with report_count === 2
  // 2. Null-location pair (eval-3 & eval-4) must NOT merge (each stays report_count === 1)
  const saltLakeCard = queue.find((inc) =>
    inc.location?.toLowerCase().includes("salt lake")
  );
  const nullCards = queue.filter((inc) => inc.location === null);
  const allNullUnmerged = nullCards.every((c) => c.report_count === 1);

  let mergeChecksPassed = 0;
  if (saltLakeCard && saltLakeCard.report_count === 2) mergeChecksPassed += 1;
  if (allNullUnmerged && nullCards.length >= 4) mergeChecksPassed += 1;

  const duplicateMergePrecisionPct = Math.round((mergeChecksPassed / 2) * 100);
  const extractionAccuracyPct = Math.round(
    (correctExtractions / EVAL_DATASET.length) * 100
  );
  const hallucinationRatePct =
    nullLocationTotal > 0
      ? Math.round((hallucinatedLocations / nullLocationTotal) * 100)
      : 0;
  const piiRedactionPct =
    piiTotal > 0 ? Math.round((piiPassed / piiTotal) * 100) : 100;

  return {
    total_samples: EVAL_DATASET.length,
    extraction_accuracy_pct: extractionAccuracyPct,
    hallucination_rate_pct: hallucinationRatePct,
    duplicate_merge_precision_pct: duplicateMergePrecisionPct,
    pii_redaction_pct: piiRedactionPct,
    used_fallback: fallbackCount > 0,
    details,
  };
}

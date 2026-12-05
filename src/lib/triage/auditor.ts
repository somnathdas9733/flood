import { ExtractedIncident, VerificationStatus } from "./types";

export interface AuditResult {
  needsHumanVerification: boolean;
  verificationReasons: string[];
  status: VerificationStatus;
}

/**
 * Stage 5a: Auditor Agent
 *
 * Flags reports with confidence < 0.7, location === null,
 * or suspected pranks as "Needs Human Verification".
 */
export function auditIncident(
  extracted: ExtractedIncident,
  options: { isPrankSuspected: boolean; isFallback: boolean }
): AuditResult {
  const reasons: string[] = [];

  if (extracted.location === null) {
    reasons.push("Location Unknown (not explicitly stated)");
  }

  if (extracted.confidence < 0.7) {
    reasons.push(
      `Low AI confidence (${Math.round(extracted.confidence * 100)}% < 70%)`
    );
  }

  if (options.isPrankSuspected) {
    reasons.push("Suspected prank, spam, or prompt-injection attempt");
  }

  if (options.isFallback) {
    reasons.push("Processed via deterministic offline fallback classifier");
  }

  const needsHumanVerification =
    extracted.confidence < 0.7 ||
    extracted.location === null ||
    options.isPrankSuspected;

  return {
    needsHumanVerification,
    verificationReasons: reasons,
    status: needsHumanVerification ? "needs_verification" : "pending",
  };
}

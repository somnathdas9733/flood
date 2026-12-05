/**
 * Stage 1: PII Masker & XSS Sanitizer
 *
 * - Strips HTML tags and dangerous URI/script constructs to prevent XSS.
 * - Masks 10-digit Indian mobile numbers (+91, 91, 0, or bare 6-9xxxxxxxxx)
 *   as [PHONE_REDACTED] before any text is sent to Gemini or stored in cards.
 */

const HTML_TAG_REGEX = /<[^>]*>?/gi;
const DANGEROUS_PROTOCOL_REGEX = /\b(?:javascript|vbscript|data):/gi;

/**
 * Matches Indian 10-digit mobile numbers in common formats:
 * - +91 9876543210 / +91-98765-43210 / +919876543210
 * - 91 9876543210 / 919876543210
 * - 09876543210 / 0 98765 43210
 * - 9876543210 / 98765 43210 / 98765-43210
 * Indian mobile numbers start with digits 6, 7, 8, or 9.
 */
const INDIAN_MOBILE_REGEX =
  /(?<!\d)(?:\+?91[\s.-]?|0[\s.-]?)?[6-9]\d{4}[\s.-]?\d{5}(?!\d)/g;

export interface SanitizeResult {
  sanitized: string;
  maskedCount: number;
  hadHtml: boolean;
}

export function sanitizeAndMaskPII(input: string): SanitizeResult {
  if (!input || typeof input !== "string") {
    return { sanitized: "", maskedCount: 0, hadHtml: false };
  }

  let hadHtml = false;
  let cleaned = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, (m) => {
    hadHtml = true;
    return m ? " " : " ";
  });

  cleaned = cleaned.replace(HTML_TAG_REGEX, () => {
    hadHtml = true;
    return " ";
  });

  cleaned = cleaned.replace(DANGEROUS_PROTOCOL_REGEX, () => {
    hadHtml = true;
    return "";
  });

  let maskedCount = 0;
  const masked = cleaned.replace(INDIAN_MOBILE_REGEX, () => {
    maskedCount += 1;
    return "[PHONE_REDACTED]";
  });

  const normalized = masked.replace(/\s+/g, " ").trim();

  return {
    sanitized: normalized,
    maskedCount,
    hadHtml,
  };
}

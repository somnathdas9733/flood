import { describe, it, expect, vi, afterEach } from "vitest";
import { sanitizeAndMaskPII } from "@/lib/triage/sanitizer";
import { mergeOrAppendIncident } from "@/lib/triage/deduper";
import { processTriageBatch } from "@/lib/triage/pipeline";
import { extractIncidentWithGemini } from "@/lib/triage/extractor";
import { TriageIncident } from "@/lib/triage/types";

describe("AapdaTriage AI 5-Stage Pipeline", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("1. PII Masker & XSS Sanitizer", () => {
    it("masks 10-digit Indian mobile numbers in +91, 0, and bare formats", () => {
      const input =
        "Help at Salt Lake! Call +91 9876543210, alt 09830112233 or 9198765-01234 or 7003123456. 5 people trapped.";
      const result = sanitizeAndMaskPII(input);

      expect(result.maskedCount).toBe(4);
      expect(result.sanitized).not.toContain("9876543210");
      expect(result.sanitized).not.toContain("9830112233");
      expect(result.sanitized).not.toContain("7003123456");
      expect(result.sanitized).toContain("[PHONE_REDACTED]");
      expect(result.sanitized).toContain("5 people trapped.");
    });

    it("strips HTML tags and script payloads to prevent XSS", () => {
      const input =
        '<script>alert("xss")</script><b>Trapped</b> in <img src=x onerror=alert(1)> Gosaba 9876543210';
      const result = sanitizeAndMaskPII(input);

      expect(result.hadHtml).toBe(true);
      expect(result.sanitized).not.toContain("<script>");
      expect(result.sanitized).not.toContain("<b>");
      expect(result.sanitized).not.toContain("<img");
      expect(result.sanitized).toContain("Trapped in Gosaba [PHONE_REDACTED]");
    });
  });

  describe("2. Null Location Handling & Deduplication Rules", () => {
    const baseIncident = (
      overrides: Partial<TriageIncident>
    ): TriageIncident => ({
      id: "id-1",
      raw_message: "msg",
      masked_message: "msg",
      language: "Hinglish",
      location: null,
      lat: null,
      lng: null,
      people_count: 3,
      injuries: null,
      resources_needed: ["Rescue Boat"],
      urgency: "Critical",
      confidence: 0.65,
      reason: "Test reason",
      report_count: 1,
      merged_messages: ["msg"],
      suggested_teams: ["1. NDRF / SDRF Rescue Boat Unit"],
      suggestion_badge: "AI Suggestion Only — Human Approval Required",
      needs_human_verification: true,
      verification_reasons: ["Location Unknown"],
      status: "needs_verification",
      is_fallback: true,
      is_prank_suspected: false,
      prompt_version: "v1.2.0",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...overrides,
    });

    it("NEVER merges duplicate reports when location is null", () => {
      const first = baseIncident({ id: "null-1", location: null });
      const second = baseIncident({ id: "null-2", location: null });

      const step1 = mergeOrAppendIncident([], first);
      const step2 = mergeOrAppendIncident(step1.queue, second);

      expect(step2.merged).toBe(false);
      expect(step2.queue).toHaveLength(2);
      expect(step2.queue[0].report_count).toBe(1);
      expect(step2.queue[1].report_count).toBe(1);
    });

    it("merges reports when location !== null and location/incident match", () => {
      const first = baseIncident({
        id: "sl-1",
        location: "Salt Lake Sector V, Kolkata",
        lat: 22.5726,
        lng: 88.431,
        needs_human_verification: false,
        status: "pending",
      });
      const second = baseIncident({
        id: "sl-2",
        location: "Salt Lake Sector V, Kolkata",
        lat: 22.5726,
        lng: 88.431,
        masked_message: "Second report from Salt Lake Sector V",
      });

      const step1 = mergeOrAppendIncident([], first);
      const step2 = mergeOrAppendIncident(step1.queue, second);

      expect(step2.merged).toBe(true);
      expect(step2.queue).toHaveLength(1);
      expect(step2.queue[0].report_count).toBe(2);
      expect(step2.queue[0].merged_messages).toHaveLength(2);
    });

    it("returns location: null and flags Needs Human Verification when no location is stated", async () => {
      const res = await processTriageBatch(
        ["Bachao!! Ghar mein paani bhar gaya hai, 3 bacche trapped hain!"],
        [],
        { forceFallback: true }
      );

      expect(res.incidents).toHaveLength(1);
      const card = res.incidents[0];
      expect(card.location).toBeNull();
      expect(card.lat).toBeNull();
      expect(card.lng).toBeNull();
      expect(card.needs_human_verification).toBe(true);
      expect(card.status).toBe("needs_verification");
    });
  });

  describe("3. API Failure & Deterministic Fallback Behavior", () => {
    it("falls back to deterministic keyword classifier when Gemini API key is missing or fails", async () => {
      const prevKey = process.env.GEMINI_API_KEY;
      delete process.env.GEMINI_API_KEY;

      const result = await extractIncidentWithGemini(
        "Salt Lake Sector V mein paani bhar gaya, blood loss aur 4 people trapped!"
      );

      expect(result.isFallback).toBe(true);
      expect(result.extracted.urgency).toBe("Critical");
      expect(result.extracted.location).toContain("Salt Lake");
      expect(result.extracted.people_count).toBe(4);

      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    });

    it("classifies 'bachao', 'paani', 'help' via fallback without crashing", async () => {
      const res = await processTriageBatch(
        ["Paani badh raha hai, bachao help please!"],
        [],
        { forceFallback: true }
      );

      expect(res.fallback_count).toBe(1);
      expect(res.incidents[0].urgency).toBe("High");
      expect(res.incidents[0].suggestion_badge).toBe(
        "AI Suggestion Only — Human Approval Required"
      );
    });
  });
});

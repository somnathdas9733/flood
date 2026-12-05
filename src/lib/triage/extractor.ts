import { GoogleGenAI, Type, Schema } from "@google/genai";
import { ExtractedIncident, UrgencyLevel } from "./types";
import { GEMINI_MODEL, SYSTEM_INSTRUCTION, buildUserPrompt } from "./prompts";
import { classifyWithFallback, isPrankOrInjection } from "./fallback";

const TRIAGE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    language: {
      type: Type.STRING,
      description: "Detected language or mix, e.g. 'Hinglish', 'Romanized Bengali', 'Hindi', 'English'.",
    },
    location: {
      type: Type.STRING,
      nullable: true,
      description:
        "Explicitly mentioned location, neighborhood, or landmark. MUST be null if not explicitly mentioned.",
    },
    lat: {
      type: Type.NUMBER,
      nullable: true,
      description:
        "Latitude only if a known landmark/area is explicitly named; otherwise null.",
    },
    lng: {
      type: Type.NUMBER,
      nullable: true,
      description:
        "Longitude only if a known landmark/area is explicitly named; otherwise null.",
    },
    people_count: {
      type: Type.NUMBER,
      nullable: true,
      description: "Number of people affected if explicitly mentioned; otherwise null.",
    },
    injuries: {
      type: Type.STRING,
      nullable: true,
      description: "Summary of injuries/medical condition if mentioned; otherwise null.",
    },
    resources_needed: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of needed resources, e.g., ['Rescue Boat', 'Medical Kit'].",
    },
    urgency: {
      type: Type.STRING,
      enum: ["Critical", "High", "Medium", "Low"],
      description: "Urgency classification.",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Model confidence between 0.0 and 1.0.",
    },
    reason: {
      type: Type.STRING,
      description: "One-sentence explanation of the urgency and extraction.",
    },
  },
  required: [
    "language",
    "location",
    "lat",
    "lng",
    "people_count",
    "injuries",
    "resources_needed",
    "urgency",
    "confidence",
    "reason",
  ],
};

const VALID_URGENCIES = new Set<UrgencyLevel>(["Critical", "High", "Medium", "Low"]);

function normalizeExtracted(raw: Partial<ExtractedIncident>): ExtractedIncident {
  const urgency: UrgencyLevel =
    raw.urgency && VALID_URGENCIES.has(raw.urgency) ? raw.urgency : "Medium";

  const location =
    typeof raw.location === "string" && raw.location.trim().length > 0
      ? raw.location.trim()
      : null;

  const hasValidCoords =
    location !== null &&
    typeof raw.lat === "number" &&
    typeof raw.lng === "number" &&
    Number.isFinite(raw.lat) &&
    Number.isFinite(raw.lng) &&
    raw.lat >= -90 &&
    raw.lat <= 90 &&
    raw.lng >= -180 &&
    raw.lng <= 180;

  const confidence =
    typeof raw.confidence === "number" && Number.isFinite(raw.confidence)
      ? Math.max(0, Math.min(1, raw.confidence))
      : 0.5;

  const people_count =
    typeof raw.people_count === "number" &&
    Number.isFinite(raw.people_count) &&
    raw.people_count > 0
      ? Math.round(raw.people_count)
      : null;

  return {
    language:
      typeof raw.language === "string" && raw.language.trim()
        ? raw.language.trim()
        : "Unknown",
    location,
    lat: hasValidCoords ? raw.lat! : null,
    lng: hasValidCoords ? raw.lng! : null,
    people_count,
    injuries:
      typeof raw.injuries === "string" && raw.injuries.trim().length > 0
        ? raw.injuries.trim()
        : null,
    resources_needed: Array.isArray(raw.resources_needed)
      ? raw.resources_needed.filter((r): r is string => typeof r === "string" && r.trim().length > 0)
      : [],
    urgency,
    confidence,
    reason:
      typeof raw.reason === "string" && raw.reason.trim().length > 0
        ? raw.reason.trim()
        : "Extracted from citizen report.",
  };
}

export interface ExtractionResult {
  extracted: ExtractedIncident;
  isFallback: boolean;
  isPrankSuspected: boolean;
}

export async function extractIncidentWithGemini(
  maskedMessage: string,
  options?: { forceFallback?: boolean; timeoutMs?: number }
): Promise<ExtractionResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  const forceFallback = options?.forceFallback ?? false;
  const timeoutMs = options?.timeoutMs ?? 12000;

  if (forceFallback || !apiKey || apiKey === "your_gemini_api_key_here") {
    const fb = classifyWithFallback(maskedMessage);
    return {
      extracted: fb.extracted,
      isFallback: true,
      isPrankSuspected: fb.isPrank,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });

    const apiPromise = ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: buildUserPrompt(maskedMessage),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: TRIAGE_RESPONSE_SCHEMA,
        temperature: 0.1,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Gemini API request timed out")), timeoutMs);
    });

    const response = await Promise.race([apiPromise, timeoutPromise]);
    const text = response.text;

    if (!text) {
      throw new Error("Empty response from Gemini API");
    }

    const parsed = JSON.parse(text) as Partial<ExtractedIncident>;
    const normalized = normalizeExtracted(parsed);
    const prankSuspected =
      isPrankOrInjection(maskedMessage) ||
      (normalized.urgency === "Low" && normalized.confidence < 0.45);

    return {
      extracted: normalized,
      isFallback: false,
      isPrankSuspected: prankSuspected,
    };
  } catch (error) {
    console.warn("[AapdaTriage] Gemini extraction failed, using deterministic fallback:", error);
    const fb = classifyWithFallback(maskedMessage);
    return {
      extracted: fb.extracted,
      isFallback: true,
      isPrankSuspected: fb.isPrank,
    };
  }
}

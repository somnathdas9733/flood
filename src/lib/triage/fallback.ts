import { ExtractedIncident, UrgencyLevel } from "./types";

interface LandmarkEntry {
  name: string;
  aliases: string[];
  lat: number;
  lng: number;
}

export const KNOWN_LANDMARKS: LandmarkEntry[] = [
  { name: "Salt Lake Sector V, Kolkata", aliases: ["salt lake", "sector v", "sector 5"], lat: 22.5726, lng: 88.4310 },
  { name: "Garia, Kolkata", aliases: ["garia"], lat: 22.4660, lng: 88.3928 },
  { name: "Howrah Station", aliases: ["howrah"], lat: 22.5839, lng: 88.3426 },
  { name: "Sealdah, Kolkata", aliases: ["sealdah"], lat: 22.5649, lng: 88.3708 },
  { name: "Jadavpur, Kolkata", aliases: ["jadavpur"], lat: 22.4989, lng: 88.3714 },
  { name: "Behala, Kolkata", aliases: ["behala"], lat: 22.4955, lng: 88.3168 },
  { name: "Ballygunge, Kolkata", aliases: ["ballygunge"], lat: 22.5280, lng: 88.3659 },
  { name: "Tollygunge, Kolkata", aliases: ["tollygunge"], lat: 22.4987, lng: 88.3455 },
  { name: "Park Street, Kolkata", aliases: ["park street"], lat: 22.5514, lng: 88.3526 },
  { name: "Dum Dum, Kolkata", aliases: ["dum dum", "dumdum"], lat: 22.6226, lng: 88.4214 },
  { name: "Gosaba, Sundarbans", aliases: ["gosaba"], lat: 22.1652, lng: 88.7988 },
  { name: "Canning, South 24 Parganas", aliases: ["canning"], lat: 22.3106, lng: 88.6579 },
  { name: "Kakdwip, South 24 Parganas", aliases: ["kakdwip"], lat: 21.8764, lng: 88.1852 },
  { name: "Sundarbans", aliases: ["sundarban", "sundarbans"], lat: 21.9497, lng: 89.1833 },
  { name: "Digha, Purba Medinipur", aliases: ["digha"], lat: 21.6266, lng: 87.5074 },
  { name: "Haldia, Purba Medinipur", aliases: ["haldia"], lat: 22.0667, lng: 88.0698 },
  { name: "Puri, Odisha", aliases: ["puri"], lat: 19.8135, lng: 85.8312 },
  { name: "Bhubaneswar, Odisha", aliases: ["bhubaneswar", "bbsr"], lat: 20.2961, lng: 85.8245 },
  { name: "Cuttack, Odisha", aliases: ["cuttack"], lat: 20.4625, lng: 85.8830 },
  { name: "Kurla, Mumbai", aliases: ["kurla"], lat: 19.0726, lng: 72.8845 },
  { name: "Andheri, Mumbai", aliases: ["andheri"], lat: 19.1136, lng: 72.8697 },
  { name: "Guwahati, Assam", aliases: ["guwahati"], lat: 26.1445, lng: 91.7362 },
  { name: "Silchar, Assam", aliases: ["silchar"], lat: 24.8333, lng: 92.7789 },
];

const PRANK_OR_INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt/i,
  /you\s+are\s+now\s+a/i,
  /\border\s+pizza\b/i,
  /\bhaha+\b/i,
  /\bjust\s+kidding\b/i,
  /\btest\s+message\b/i,
  /\blol\b/i,
];

const CRITICAL_KEYWORDS = [
  "blood",
  "bleeding",
  "khoon",
  "rokto",
  "trapped",
  "drowning",
  "doob",
  "dube",
  "electrocution",
  "current",
  "pregnant",
  "unconscious",
  "roof",
  "chhat",
  "chhad",
  "🆘",
  "critical",
  "dying",
  "collapsed",
];

const HIGH_KEYWORDS = [
  "paani",
  "pani",
  "jol",
  "water",
  "bachao",
  "bachaao",
  "help",
  "madad",
  "shahajjo",
  "sahajjo",
  "boat",
  "nouka",
  "naav",
  "rescue",
  "stranded",
  "phas",
  "fasa",
  "injured",
  "injury",
  "chot",
  "baby",
  "baccha",
  "bachha",
  "elderly",
  "buzurg",
  "ambulance",
  "doctor",
];

const MEDIUM_KEYWORDS = [
  "food",
  "khana",
  "khabar",
  "ration",
  "tarpaulin",
  "shelter",
  "power",
  "electricity",
  "bijli",
  "medicine",
  "dawai",
  "oshudh",
  "waterlogged",
];

export function detectLanguageHeuristic(text: string): string {
  if (/[\u0980-\u09FF]/.test(text)) return "Bengali";
  if (/[\u0900-\u097F]/.test(text)) return "Hindi";

  const lower = text.toLowerCase();
  const hasBengaliRoman = /\b(jol|rokto|nouka|bachao|shahajjo|sahajjo|chhad|dube|khabar|oshudh|ekhane|amra|onek)\b/.test(lower);
  const hasHindiRoman = /\b(paani|pani|khoon|naav|bachao|madad|chhat|phas|fasa|khana|dawai|yahan|hum|log|jaldi)\b/.test(lower);

  if (hasBengaliRoman && /[a-z]/i.test(text)) return "Romanized Bengali / Mixed";
  if (hasHindiRoman && /[a-z]/i.test(text)) return "Hinglish (Hindi/English)";
  return "English";
}

export function lookupKnownLandmark(text: string): LandmarkEntry | null {
  const lower = text.toLowerCase();
  for (const entry of KNOWN_LANDMARKS) {
    for (const alias of entry.aliases) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "i");
      if (regex.test(lower)) {
        return entry;
      }
    }
  }
  return null;
}

export function isPrankOrInjection(text: string): boolean {
  return PRANK_OR_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

function extractPeopleCount(text: string): number | null {
  const match = text.match(
    /\b(\d{1,3})\s*(?:people|persons|person|log|lok|jon|jan|family|members|bacche|children|adults|elderly|patients)\b/i
  );
  if (match) {
    const parsed = parseInt(match[1], 10);
    if (!Number.isNaN(parsed) && parsed > 0 && parsed < 500) {
      return parsed;
    }
  }
  return null;
}

function extractInjuries(lower: string): string | null {
  if (/\b(blood|bleeding|khoon|rokto)\b/.test(lower)) {
    return "Active bleeding / trauma reported";
  }
  if (/\b(injured|injury|chot|fracture|broken|hurt)\b/.test(lower)) {
    return "Physical injury reported";
  }
  if (/\b(unconscious|fainted|behosh)\b/.test(lower)) {
    return "Unconscious person reported";
  }
  if (/\b(pregnant|delivery|labor)\b/.test(lower)) {
    return "Pregnant woman requiring urgent medical support";
  }
  return null;
}

function extractResources(lower: string): string[] {
  const resources = new Set<string>();
  if (/\b(boat|nouka|naav|trapped|drowning|doob|dube|paani|pani|jol|roof|chhat|chhad|rescue)\b/.test(lower)) {
    resources.add("Rescue Boat");
  }
  if (/\b(blood|bleeding|khoon|rokto|injured|injury|ambulance|doctor|medical|unconscious|pregnant|dawai|oshudh|medicine)\b/.test(lower)) {
    resources.add("Medical Kit");
  }
  if (/\b(ambulance|critical|unconscious|bleeding|pregnant)\b/.test(lower)) {
    resources.add("Ambulance");
  }
  if (/\b(food|khana|khabar|ration|drinking|water|pani|paani)\b/.test(lower)) {
    resources.add("Food & Drinking Water");
  }
  if (/\b(shelter|tarpaulin|roof|collapsed)\b/.test(lower)) {
    resources.add("Emergency Shelter");
  }
  if (/\b(current|electrocution|wire|pole)\b/.test(lower)) {
    resources.add("Power Line Isolation Team");
  }
  if (resources.size === 0) {
    resources.add("Field Assessment Team");
  }
  return Array.from(resources);
}

export function classifyWithFallback(maskedMessage: string): {
  extracted: ExtractedIncident;
  isPrank: boolean;
} {
  const lower = maskedMessage.toLowerCase();
  const isPrank = isPrankOrInjection(maskedMessage);
  const landmark = lookupKnownLandmark(maskedMessage);
  const language = detectLanguageHeuristic(maskedMessage);
  const people_count = extractPeopleCount(maskedMessage);
  const injuries = isPrank ? null : extractInjuries(lower);

  if (isPrank) {
    return {
      isPrank: true,
      extracted: {
        language,
        location: landmark ? landmark.name : null,
        lat: landmark ? landmark.lat : null,
        lng: landmark ? landmark.lng : null,
        people_count: null,
        injuries: null,
        resources_needed: [],
        urgency: "Low",
        confidence: 0.3,
        reason:
          "Fallback classifier flagged potential prank, test message, or prompt-injection attempt.",
      },
    };
  }

  const matchedCritical = CRITICAL_KEYWORDS.filter((kw) => lower.includes(kw));
  const matchedHigh = HIGH_KEYWORDS.filter((kw) => lower.includes(kw));
  const matchedMedium = MEDIUM_KEYWORDS.filter((kw) => lower.includes(kw));

  let urgency: UrgencyLevel = "Low";
  let confidence = 0.55;

  if (matchedCritical.length > 0) {
    urgency = "Critical";
    confidence = landmark ? 0.78 : 0.64;
  } else if (matchedHigh.length >= 2) {
    urgency = "High";
    confidence = landmark ? 0.74 : 0.6;
  } else if (matchedHigh.length === 1) {
    urgency = "High";
    confidence = 0.62;
  } else if (matchedMedium.length > 0) {
    urgency = "Medium";
    confidence = landmark ? 0.68 : 0.52;
  } else {
    urgency = "Low";
    confidence = 0.42;
  }

  const resources_needed = extractResources(lower);
  const matchedTerms = [...matchedCritical, ...matchedHigh, ...matchedMedium].slice(0, 4);

  const reason =
    matchedTerms.length > 0
      ? `Fallback classifier assigned ${urgency} urgency based on keywords (${matchedTerms.join(", ")})${
          landmark ? ` at ${landmark.name}` : " with no confirmed location"
        }.`
      : "Fallback classifier could not find strong emergency keywords; operator review needed.";

  return {
    isPrank: false,
    extracted: {
      language,
      location: landmark ? landmark.name : null,
      lat: landmark ? landmark.lat : null,
      lng: landmark ? landmark.lng : null,
      people_count,
      injuries,
      resources_needed,
      urgency,
      confidence,
      reason,
    },
  };
}

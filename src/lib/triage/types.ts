export type UrgencyLevel = "Critical" | "High" | "Medium" | "Low";

export type VerificationStatus =
  | "pending"
  | "needs_verification"
  | "confirmed"
  | "rejected";

export interface ExtractedIncident {
  language: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  people_count: number | null;
  injuries: string | null;
  resources_needed: string[];
  urgency: UrgencyLevel;
  confidence: number;
  reason: string;
}

export interface TriageIncident extends ExtractedIncident {
  id: string;
  raw_message: string;
  masked_message: string;
  report_count: number;
  merged_messages: string[];
  suggested_teams: string[];
  suggestion_badge: string;
  needs_human_verification: boolean;
  verification_reasons: string[];
  status: VerificationStatus;
  is_fallback: boolean;
  is_prank_suspected: boolean;
  prompt_version: string;
  created_at: string;
  updated_at: string;
}

export interface TriageRequestBody {
  message?: string;
  messages?: string[];
  existingQueue?: TriageIncident[];
  forceFallback?: boolean;
}

export interface TriageResponseBody {
  incidents: TriageIncident[];
  processed_count: number;
  merged_count: number;
  fallback_count: number;
  prompt_version: string;
}

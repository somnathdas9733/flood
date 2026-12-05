# AapdaTriage AI — Disaster Control-Room Triage Assistant

> **Decision-Support Prototype Only — Not a live emergency service.**

**AapdaTriage AI** helps emergency control-room operators during floods and cyclones process chaotic, multilingual citizen SOS messages (mixed Hindi, Hinglish, Romanized Bengali, Bengali script, English, emojis, and typos) into a ranked, human-verifiable action queue and verified incident map.

---

## Key Features

- **5-Stage Server-Side Triage Pipeline (`/api/triage`)**:
  1. **PII Masker & XSS Sanitizer**: Strips HTML/script tags and redacts 10-digit Indian mobile numbers (`+91`, `0`, or bare) as `[PHONE_REDACTED]` before LLM processing or UI rendering.
  2. **Extractor Agent (`gemini-2.5-flash` Structured Output)**: Uses `@google/genai` with `responseSchema` to extract strict JSON (`language`, `location`, `lat`, `lng`, `people_count`, `injuries`, `resources_needed`, `urgency`, `confidence`, `reason`). Enforces strict `null` location when not explicitly stated.
  3. **Deduper Agent**: Merges duplicate reports (`report_count` badge) **only** when `location !== null` and location/incident type match. **Never merges `null`-location reports.**
  4. **Planner Agent**: Recommends prioritized response teams (e.g., *1. NDRF / SDRF Rescue Boat Unit, 2. 108 Emergency Ambulance*) clearly badged **"AI Suggestion Only — Human Approval Required"**.
  5. **Auditor & Graceful Fallback**: Flags reports with `confidence < 0.7`, `location === null`, or suspected pranks/prompt injections as **"Needs Human Verification"**. Automatically falls back to a deterministic keyword classifier if the Gemini API is unavailable or times out.
- **3-Column Control-Room Dashboard**:
  - **Left Column**: Single/bulk (newline-separated) message ingestion, Web Speech API voice input (`en-IN`, `hi-IN`, `bn-IN`), and **"Simulate Cyclone Night"** (streams 15 realistic mixed-language SOS messages every 2 seconds).
  - **Center Column**: Ranked Action Queue sorted `Critical → High → Medium → Low` with filter tabs (`All`, `Critical`, `Needs Verification`, `Confirmed`) and **Confirm / Edit / Reject** operator controls.
  - **Right Column**: Interactive **Leaflet.js (OpenStreetMap)** map plotting pins **only** for confirmed reports with non-null locations, plus a **Trust & Evaluation Panel** running a 10-message labelled evaluation suite.
- **Multilingual UI**: Full interface toggle for **English**, **हिंदी (Hindi)**, and **বাংলা (Bengali)**.

---

## Architecture Diagram

```mermaid
flowchart LR
    A["Citizen SOS / Voice / Cyclone Sim"] --> B["Stage 1: PII Masker & XSS Sanitizer"]
    B --> C["Stage 2: Gemini 2.5 Flash Extractor"]
    C -- "API Error / Timeout" --> F["Stage 5b: Deterministic Keyword Fallback"]
    C --> D["Stage 4: Planner Agent"]
    F --> D
    D --> E["Stage 5a: Auditor Agent"]
    E --> G["Stage 3: Deduper Agent"]
    G --> H["Ranked Action Queue (Operator Confirm/Edit/Reject)"]
    H -- "Confirmed + Location != null" --> I["Leaflet OpenStreetMap"]
```

---

## Setup Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and add your server-side Gemini API key:
   ```bash
   cp .env.example .env.local
   ```
   Edit `.env.local`:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key
   ```
   *(If `GEMINI_API_KEY` is omitted, the app automatically operates using the deterministic offline fallback classifier.)*

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. **Run automated tests**:
   ```bash
   npm test
   ```

---

## Prompt Versioning & Security Measures

- **Prompt Versioning**: Prompts and model identifiers are versioned in `src/lib/triage/prompts.ts` (`PROMPT_VERSION = "v1.2.0"`, `GEMINI_MODEL = "gemini-2.5-flash"`), and every triaged incident records `prompt_version` for auditability.
- **Prompt Injection Defense**: Citizen messages are wrapped in `<citizen_message>...</citizen_message>` tags with explicit system instructions to treat tag contents strictly as untrusted data and ignore embedded commands.
- **Server-Side Key Isolation**: `GEMINI_API_KEY` is read exclusively in server-side Route Handlers (`src/app/api/triage/route.ts`) and never exposed via `NEXT_PUBLIC_*`.
- **Zero Auto-Dispatch / Zero Location Hallucination**: No team is ever dispatched automatically, and no pin is plotted on the map until an operator explicitly clicks **Confirm** on an incident with a verified non-null location.

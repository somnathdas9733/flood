import { NextResponse } from "next/server";
import { processTriageBatch } from "@/lib/triage/pipeline";
import { sanitizeAndMaskPII } from "@/lib/triage/sanitizer";
import {
  getAllIncidents,
  getUnprocessedMessages,
  insertRawMessages,
  markMessagesProcessed,
  saveAllIncidents,
} from "@/lib/db/store";

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }
    if (typeof body !== "object" || body === null) {
      return NextResponse.json(
        { error: "Request body must be a JSON object." },
        { status: 400 }
      );
    }
    const { message, messages, forceFallback } = body as {
      message?: unknown;
      messages?: unknown;
      forceFallback?: unknown;
    };

    const rawInputs: string[] = [];
    if (typeof message === "string" && message.trim().length > 0) {
      rawInputs.push(message);
    }
    if (Array.isArray(messages)) {
      for (const m of messages) {
        if (typeof m === "string" && m.trim().length > 0) {
          rawInputs.push(m);
        }
      }
    }

    if (rawInputs.length === 0) {
      return NextResponse.json(
        { error: "At least one non-empty message is required." },
        { status: 400 }
      );
    }

    // 1. Sanitize & PII-mask before storing in Neon PostgreSQL
    const maskedInputs = rawInputs
      .map((m) => sanitizeAndMaskPII(m).sanitized)
      .filter((m) => m.length > 0);

    if (maskedInputs.length === 0) {
      return NextResponse.json(
        { error: "Messages contained no valid text after sanitization." },
        { status: 400 }
      );
    }

    // 2. Store citizen messages in database
    await insertRawMessages(maskedInputs);

    // 3. Read unprocessed messages & existing incidents from database
    const pendingMessages = await getUnprocessedMessages();
    const existingIncidents = await getAllIncidents();

    // 4. AI reads messages from database, summarizes, and merges same problem/location
    const result = await processTriageBatch(
      pendingMessages.map((m) => m.masked_message),
      existingIncidents,
      {
        forceFallback: forceFallback === true,
      }
    );

    // 5. Persist summarized/merged incidents and mark raw messages processed
    await saveAllIncidents(result.incidents);
    await markMessagesProcessed(pendingMessages.map((m) => m.id));

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[/api/triage] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to process triage request." },
      { status: 500 }
    );
  }
}

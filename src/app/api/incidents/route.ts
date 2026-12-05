import { NextResponse } from "next/server";
import {
  clearDatabase,
  getAllIncidents,
  isNeonConfigured,
} from "@/lib/db/store";
import { sortQueueByUrgency } from "@/lib/triage/deduper";

export async function GET() {
  try {
    const incidents = sortQueueByUrgency(await getAllIncidents());
    return NextResponse.json(
      {
        incidents,
        storage: isNeonConfigured() ? "neon" : "local",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/incidents] Error:", error);
    return NextResponse.json(
      { error: "Failed to load incidents from database." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await clearDatabase();
    return NextResponse.json({ incidents: [] }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/incidents] Error:", error);
    return NextResponse.json(
      { error: "Failed to clear database." },
      { status: 500 }
    );
  }
}

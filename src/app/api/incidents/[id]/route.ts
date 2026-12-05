import { NextResponse } from "next/server";
import { updateIncidentById } from "@/lib/db/store";
import { TriageIncident } from "@/lib/triage/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<TriageIncident>;

    const updated = await updateIncidentById(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Incident not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ incident: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/incidents/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to update incident." },
      { status: 500 }
    );
  }
}

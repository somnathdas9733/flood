import { NextResponse } from "next/server";
import { updateIncidentById } from "@/lib/db/store";
import { parseEditableUpdates } from "@/lib/triage/updates";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 }
      );
    }

    const updates = parseEditableUpdates(body);
    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid editable fields provided." },
        { status: 400 }
      );
    }

    const updated = await updateIncidentById(id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Incident not found." }, { status: 404 });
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

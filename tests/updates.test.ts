import { describe, it, expect } from "vitest";
import { parseEditableUpdates } from "@/lib/triage/updates";

describe("parseEditableUpdates (PATCH body whitelist)", () => {
  it("accepts valid editable fields", () => {
    const updates = parseEditableUpdates({
      status: "confirmed",
      needs_human_verification: false,
      location: "  Salt Lake, Kolkata  ",
      lat: 22.5867,
      lng: 88.4171,
      urgency: "Critical",
      people_count: 4,
      injuries: "One leg fracture",
    });

    expect(updates).toEqual({
      status: "confirmed",
      needs_human_verification: false,
      location: "Salt Lake, Kolkata",
      lat: 22.5867,
      lng: 88.4171,
      urgency: "Critical",
      people_count: 4,
      injuries: "One leg fracture",
    });
  });

  it("ignores protected fields a client must not overwrite", () => {
    const updates = parseEditableUpdates({
      id: "evil-takeover",
      report_count: 9999,
      prompt_version: "hacked",
      raw_message: "<script>alert(1)</script>",
      created_at: "2000-01-01T00:00:00Z",
      status: "confirmed",
    });

    expect(updates).toEqual({ status: "confirmed" });
  });

  it("rejects invalid enum values, out-of-range coordinates, and bad types", () => {
    const updates = parseEditableUpdates({
      status: "nuked",
      urgency: "UltraCritical",
      lat: 999,
      lng: -999,
      people_count: -3,
      location: 42,
      needs_human_verification: "yes",
    });

    expect(updates).toEqual({});
  });

  it("returns empty updates for non-object bodies", () => {
    expect(parseEditableUpdates(null)).toEqual({});
    expect(parseEditableUpdates("confirmed")).toEqual({});
    expect(parseEditableUpdates([1, 2, 3])).toEqual({});
  });
});

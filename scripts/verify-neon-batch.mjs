/**
 * Verifies the batched SQL used by src/lib/db/store.ts against the real
 * Neon database. The neon() HTTP driver runs each statement in its own
 * implicit transaction, so this script cleans up after itself with
 * randomly-generated IDs instead of relying on ROLLBACK.
 *
 * Usage: node scripts/verify-neon-batch.mjs
 */
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const env = readFileSync(new URL("../.env", import.meta.url), "utf-8");
const url = env
  .split(/\r?\n/)
  .map((l) => l.match(/^\s*DATABASE_URL\s*=\s*(.*)\s*$/)?.[1])
  .filter(Boolean)
  .pop()
  .replace(/^"|"$/g, "");

if (!url || url.includes("user:password@ep-xxxx")) {
  console.log("SKIP: no real DATABASE_URL configured");
  process.exit(0);
}

const sql = neon(url);

const msgIds = [randomUUID(), randomUUID()];
const incIds = [randomUUID(), randomUUID()];

try {
  const now = new Date().toISOString();
  const rowsJson = JSON.stringify(
    msgIds.map((id, i) => ({
      id,
      masked_message: `verify-batch message ${i + 1}`,
      processed: false,
      created_at: now,
    }))
  );
  await sql`
    INSERT INTO raw_messages (id, masked_message, processed, created_at)
    SELECT r.id, r.masked_message, r.processed, r.created_at
    FROM jsonb_to_recordset(${rowsJson}::jsonb)
      AS r(id text, masked_message text, processed boolean, created_at timestamptz)
  `;
  console.log("PASS: batched raw_messages insert");

  await sql`UPDATE raw_messages SET processed = TRUE WHERE id = ANY(${msgIds}::text[])`;
  const check =
    await sql`SELECT COUNT(*)::int AS n FROM raw_messages WHERE id = ANY(${msgIds}::text[]) AND processed = TRUE`;
  console.log("PASS: batched mark-processed, rows updated:", check[0].n);

  const incJson = JSON.stringify([
    {
      id: incIds[0],
      urgency: "Critical",
      status: "pending",
      location: "Salt Lake, Kolkata",
      data: JSON.stringify({ id: incIds[0], urgency: "Critical" }),
      updated_at: now,
    },
    {
      id: incIds[1],
      urgency: "High",
      status: "pending",
      location: null,
      data: JSON.stringify({ id: incIds[1], urgency: "High" }),
      updated_at: now,
    },
  ]);
  await sql`
    INSERT INTO incidents (id, urgency, status, location, data, updated_at)
    SELECT r.id, r.urgency, r.status, r.location, r.data, r.updated_at
    FROM jsonb_to_recordset(${incJson}::jsonb)
      AS r(id text, urgency text, status text, location text, data jsonb, updated_at timestamptz)
    ON CONFLICT (id) DO UPDATE SET
      urgency = EXCLUDED.urgency,
      status = EXCLUDED.status,
      location = EXCLUDED.location,
      data = EXCLUDED.data,
      updated_at = EXCLUDED.updated_at
  `;
  console.log("PASS: batched incidents upsert");

  const fetched =
    await sql`SELECT data FROM incidents WHERE id = ANY(${incIds}::text[]) ORDER BY id`;
  const parsed = fetched.map((r) =>
    typeof r.data === "string" ? JSON.parse(r.data) : r.data
  );
  console.log(
    "PASS: read back",
    fetched.length,
    "incidents, ids preserved:",
    parsed.every((d) => typeof d?.id === "string")
  );
} finally {
  await sql`DELETE FROM raw_messages WHERE id = ANY(${msgIds}::text[])`;
  await sql`DELETE FROM incidents WHERE id = ANY(${incIds}::text[])`;
  console.log("Cleaned up verification rows.");
}

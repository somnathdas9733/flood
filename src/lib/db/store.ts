import fs from "fs";
import path from "path";
import crypto from "crypto";
import { neon } from "@neondatabase/serverless";
import { TriageIncident } from "@/lib/triage/types";

export interface RawCitizenMessage {
  id: string;
  masked_message: string;
  processed: boolean;
  created_at: string;
}

interface DatabaseSchema {
  raw_messages: RawCitizenMessage[];
  incidents: TriageIncident[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "triage-db.json");

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL;
  return Boolean(
    url &&
      url.trim().length > 0 &&
      !url.includes("user:password@ep-xxxx")
  );
}

function getSql() {
  return neon(process.env.DATABASE_URL!);
}

let schemaReadyPromise: Promise<void> | null = null;

async function ensureNeonSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS raw_messages (
          id TEXT PRIMARY KEY,
          masked_message TEXT NOT NULL,
          processed BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS incidents (
          id TEXT PRIMARY KEY,
          urgency TEXT NOT NULL,
          status TEXT NOT NULL,
          location TEXT,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}

// --- Local JSON fallback helpers ---

function ensureLocalDbFile(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = { raw_messages: [], incidents: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf-8");
  }
}

function readLocalDb(): DatabaseSchema {
  ensureLocalDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      raw_messages: Array.isArray(parsed.raw_messages) ? parsed.raw_messages : [],
      incidents: Array.isArray(parsed.incidents) ? parsed.incidents : [],
    };
  } catch {
    return { raw_messages: [], incidents: [] };
  }
}

function writeLocalDb(data: DatabaseSchema): void {
  ensureLocalDbFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

// --- Public Database API ---

export async function insertRawMessages(
  maskedMessages: string[]
): Promise<RawCitizenMessage[]> {
  const now = new Date().toISOString();
  const inserted: RawCitizenMessage[] = maskedMessages.map((msg) => ({
    id: crypto.randomUUID(),
    masked_message: msg,
    processed: false,
    created_at: now,
  }));

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    for (const row of inserted) {
      await sql`
        INSERT INTO raw_messages (id, masked_message, processed, created_at)
        VALUES (${row.id}, ${row.masked_message}, ${row.processed}, ${row.created_at})
      `;
    }
    return inserted;
  }

  const db = readLocalDb();
  db.raw_messages.push(...inserted);
  writeLocalDb(db);
  return inserted;
}

export async function getUnprocessedMessages(): Promise<RawCitizenMessage[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, masked_message, processed, created_at
      FROM raw_messages
      WHERE processed = FALSE
      ORDER BY created_at ASC
    `;
    return rows.map((r) => ({
      id: String(r.id),
      masked_message: String(r.masked_message),
      processed: Boolean(r.processed),
      created_at: new Date(r.created_at as string | Date).toISOString(),
    }));
  }

  const db = readLocalDb();
  return db.raw_messages.filter((m) => !m.processed);
}

export async function markMessagesProcessed(ids: string[]): Promise<void> {
  if (ids.length === 0) return;

  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    for (const id of ids) {
      await sql`
        UPDATE raw_messages
        SET processed = TRUE
        WHERE id = ${id}
      `;
    }
    return;
  }

  const idSet = new Set(ids);
  const db = readLocalDb();
  db.raw_messages = db.raw_messages.map((m) =>
    idSet.has(m.id) ? { ...m, processed: true } : m
  );
  writeLocalDb(db);
}

export async function getAllIncidents(): Promise<TriageIncident[]> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT data
      FROM incidents
      ORDER BY updated_at DESC
    `;
    return rows.map((r) => r.data as TriageIncident);
  }

  return readLocalDb().incidents;
}

export async function saveAllIncidents(incidents: TriageIncident[]): Promise<void> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    for (const inc of incidents) {
      const jsonStr = JSON.stringify(inc);
      await sql`
        INSERT INTO incidents (id, urgency, status, location, data, updated_at)
        VALUES (${inc.id}, ${inc.urgency}, ${inc.status}, ${inc.location}, ${jsonStr}::jsonb, ${inc.updated_at})
        ON CONFLICT (id) DO UPDATE SET
          urgency = EXCLUDED.urgency,
          status = EXCLUDED.status,
          location = EXCLUDED.location,
          data = EXCLUDED.data,
          updated_at = EXCLUDED.updated_at
      `;
    }
    return;
  }

  const db = readLocalDb();
  db.incidents = incidents;
  writeLocalDb(db);
}

export async function updateIncidentById(
  id: string,
  updates: Partial<TriageIncident>
): Promise<TriageIncident | null> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT data FROM incidents WHERE id = ${id} LIMIT 1
    `;
    if (rows.length === 0) return null;

    const current = rows[0].data as TriageIncident;
    const updated: TriageIncident = {
      ...current,
      ...updates,
      updated_at: new Date().toISOString(),
    };
    const jsonStr = JSON.stringify(updated);

    await sql`
      UPDATE incidents
      SET urgency = ${updated.urgency},
          status = ${updated.status},
          location = ${updated.location},
          data = ${jsonStr}::jsonb,
          updated_at = ${updated.updated_at}
      WHERE id = ${id}
    `;
    return updated;
  }

  const db = readLocalDb();
  const idx = db.incidents.findIndex((inc) => inc.id === id);
  if (idx === -1) return null;

  const updated: TriageIncident = {
    ...db.incidents[idx],
    ...updates,
    updated_at: new Date().toISOString(),
  };
  db.incidents[idx] = updated;
  writeLocalDb(db);
  return updated;
}

export async function clearDatabase(): Promise<void> {
  if (isNeonConfigured()) {
    await ensureNeonSchema();
    const sql = getSql();
    await sql`TRUNCATE TABLE raw_messages, incidents`;
    return;
  }

  writeLocalDb({ raw_messages: [], incidents: [] });
}

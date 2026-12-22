import Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { seedIfEmpty } from "./seed";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('AGENT','CUSTOMER')),
  company TEXT,
  initials TEXT NOT NULL,
  color TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tickets (
  id TEXT PRIMARY KEY,
  ref INTEGER NOT NULL UNIQUE,
  subject TEXT NOT NULL,
  condition TEXT,
  symptoms TEXT,
  onset TEXT,
  doctor_advice TEXT,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','PENDING','CLOSED')),
  priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW','NORMAL','HIGH')),
  customer_id TEXT NOT NULL REFERENCES users(id),
  agent_id TEXT REFERENCES users(id),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  first_response_at INTEGER,
  closed_at INTEGER
);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  patient_id TEXT NOT NULL REFERENCES users(id),
  doctor_id TEXT NOT NULL REFERENCES users(id),
  scheduled_at INTEGER NOT NULL,
  duration_minutes INTEGER NOT NULL DEFAULT 25,
  meet_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED','COMPLETED','CANCELLED')),
  notes TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'reply' CHECK (kind IN ('reply','note')),
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id TEXT REFERENCES users(id),
  type TEXT NOT NULL,
  detail TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_messages_ticket ON messages(ticket_id, created_at);
CREATE INDEX IF NOT EXISTS idx_events_ticket ON events(ticket_id, created_at);
CREATE INDEX IF NOT EXISTS idx_tickets_updated ON tickets(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tickets_customer ON tickets(customer_id);
CREATE INDEX IF NOT EXISTS idx_tickets_agent ON tickets(agent_id);
CREATE INDEX IF NOT EXISTS idx_appointments_ticket ON appointments(ticket_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor ON appointments(doctor_id, scheduled_at);
CREATE INDEX IF NOT EXISTS idx_appointments_patient ON appointments(patient_id, scheduled_at);
`;

function ensureTicketColumns(conn: Database.Database): void {
  const cols = conn.prepare("PRAGMA table_info(tickets)").all() as { name: string }[];
  const names = new Set(cols.map((c) => c.name));
  for (const col of ["condition", "symptoms", "onset", "doctor_advice"]) {
    if (!names.has(col)) {
      conn.exec(`ALTER TABLE tickets ADD COLUMN ${col} TEXT`);
    }
  }
}

function connect(): Database.Database {
  // Serverless hosts (Vercel) expose a read-only project directory; only the
  // OS temp directory is writable. Relay falls back to it there, or anywhere
  // RELAY_DB points to a file.
  const defaultDir = process.env.VERCEL
    ? path.join(os.tmpdir(), "relay-data")
    : path.join(process.cwd(), "data");
  const file = process.env.RELAY_DB ?? path.join(defaultDir, "relay.db");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const conn = new Database(file);
  conn.pragma("busy_timeout = 5000");
  conn.pragma("journal_mode = WAL");
  conn.pragma("synchronous = NORMAL");
  conn.pragma("foreign_keys = ON");
  conn.exec(SCHEMA);
  ensureTicketColumns(conn);
  seedIfEmpty(conn);
  return conn;
}

// Reuse one connection across hot reloads in dev.
const globalForDb = globalThis as unknown as { __relayDb?: Database.Database };

export const db: Database.Database = globalForDb.__relayDb ?? connect();

if (process.env.NODE_ENV !== "production") {
  globalForDb.__relayDb = db;
}

export function now(): number {
  return Date.now();
}

export function id(): string {
  return crypto.randomUUID();
}

export function tx<T>(fn: () => T): T {
  return db.transaction(fn)();
}

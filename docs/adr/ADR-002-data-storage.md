# ADR-002: Data storage

## Context

A fresh clone must run in two commands (NFR-10), the runtime file system on Vercel is read-only (ASR-08), and we have eight hot queries that join four tables.

## Decision

One SQLite file opened by better-sqlite3 13 with no ORM. Six tables, schema created in src/lib/db.ts, ensureTicketColumns() adds missing columns with ALTER TABLE as a light migration step, and RELAY_DB overrides the path. On Vercel the file lives in the OS temp directory because the project directory is read-only.

## Alternatives considered

A managed Postgres instance: rejected, it brings credentials, connection pooling and a second deployment target, and the two-command clone dies. An ORM such as Prisma: rejected, the schema generation step is one more thing to break and our queries are eight prepared statements, not a query language. A hosted document store: rejected, joins across tickets, messages, events and appointments are the product.

## Consequences

One writer at a time: WAL plus busy_timeout 5000 buys five seconds of patience, and beyond that the action returns an error object. The file on Vercel is ephemeral, so data does not survive a redeploy (R-01); ASR-09 is met by db:reset and the seed script, which restores demo data only. No horizontal scale-out without moving the file to a shared volume.

## Status

Accepted in week 2. Revisit if we ever run more than one instance.

---

Source: Software Design & Architecture semester report, section 6.5 (Task 6).

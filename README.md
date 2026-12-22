# Relay

A support desk with a shared inbox, live ticket threads, automatic agent assignment, and first-reply tracking.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions)
- React 19 and TypeScript
- SQLite through `better-sqlite3` (no ORM, no migration step)
- Tailwind CSS 4, hand-built SVG icons, no chart library
- Server-Sent Events for live updates

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. The database file is created and seeded on the first request.

## Demo accounts

All accounts use the password `demo1234`. The sign-in screen also has one-click buttons for the first three.

| Name | Role | Email |
| --- | --- | --- |
| Dana Whitfield | Agent | dana@relay.dev |
| Marcus Reed | Agent | marcus@relay.dev |
| Alex Chen | Customer, Northwind Retail | alex@northwind.co |
| Priya Nair | Customer, Loop Studio | priya@loopstudio.io |
| Tom Okafor | Customer, Bracken Health | tom@brackenhealth.com |

## The ten-second demo

1. Open two browser windows next to each other.
2. Sign in as Priya in one and Dana in the other.
3. Open ticket #1053 in both.
4. Send a reply from either window. It appears in the other window without a reload, and the status changes from Open to Pending.

## How it works

**Ticket state machine.** `src/lib/tickets.ts` holds the only place where a status may change. Open goes to Pending or Closed, Pending goes to Open or Closed, Closed goes to Open. An agent reply moves an open ticket to Pending (waiting on the customer). A customer reply on a Pending or Closed ticket reopens it. Every accepted change writes an event row, which feeds the activity rail.

**Landing page.** `/` is a public landing page for signed-out visitors with a product tour, the workflow, and one-click demo sign-in. Signed-in users are redirected to their home (`/inbox` for agents, `/tickets` for customers).

**Automatic assignment.** A new ticket goes to the agent with the fewest open tickets, then to the oldest agent on a tie. It runs in one SQL statement.

**Live updates.** `src/lib/bus.ts` is an in-process pub/sub. Each change publishes to the ticket channel and to the inbox channel. `GET /api/stream?channel=ticket:<id>` holds an SSE connection, filters by channel, and sends a keep-alive every 20 seconds. The `Live` component refreshes the current route on each event. A customer can only subscribe to their own ticket channel.

**Response times.** `first_response_at` is set on the first agent reply, never on an internal note. The inbox chart groups those rows by day and shows the daily average for the last seven days.

**Access.** A session cookie points at a row in `sessions`. A customer sees only their own tickets and cannot see internal notes. Agents see everything. Server actions and the stream route both check this, not just the UI.

## Data model

Six tables in `data/relay.db`:

- `users` – customers and agents, with role, company, and avatar colour
- `sessions` – session token, user, expiry
- `tickets` – subject, status, priority, customer, agent, timestamps
- `messages` – replies and internal notes
- `events` – created, assigned, status changes, replies, notes
- `appointments` – scheduled visit, Google Meet link, status, who booked it

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # production server
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run db:reset   # delete the database; it is seeded again on the next start
```

## Notes and limits

The event bus lives in the Node process, so live updates work with one server process. With more than one instance you would need Redis pub/sub or a database-backed stream. SQLite is local and synchronous, which suits a demo and a single-instance deployment.

## Deploying

Relay is a server-rendered app (server actions, an SSE route, and SQLite), so it needs a Node host such as Vercel. It cannot run on a static host like GitHub Pages.

On Vercel the project directory is read-only, so the app stores its database in the OS temp directory (`/tmp/relay-data/relay.db`) instead of `data/`. Set `RELAY_DB` to a file path to override this. That file is per-instance and is thrown away when an instance is recycled, so the demo data resets and edits are not shared across instances. For durable data or multi-instance live updates, point Relay at a hosted database and a shared pub/sub.

`npm run build` seeds the database from several worker processes at once, so seeding takes SQLite's write lock (`BEGIN IMMEDIATE`) and re-checks for existing rows inside it.

## Report artefacts

The Software Design & Architecture semester report is written against this
repository. Its supporting material lives here so a reviewer can check the
report against the code:

- `docs/adr/` - the eight architecture decision records referenced in Task 6
- `docs/diagrams/` - the context, C4, sequence, state, ERD and deployment
  drawings used in Task 7
- `docs/atam/minutes.md` - the evaluation minutes behind Task 8
- `tests/` - the load, stream latency, authorisation and Lighthouse scripts
  used in Task 9, with how to run them

Report: `Software Design & Architecture - Relay Care`, four members, semester 5.

import { db, id, now, tx } from "./db";
import { publish } from "./bus";
import type {
  Appointment,
  AppointmentStatus,
  Message,
  Priority,
  Role,
  Status,
  Ticket,
  TicketEvent,
  User,
} from "./types";

const DAY = 86_400_000;

const TICKET_SELECT = `
  SELECT t.id, t.ref, t.subject, t.condition, t.symptoms, t.onset,
         t.doctor_advice AS doctorAdvice, t.status, t.priority,
         t.customer_id AS customerId, t.agent_id AS agentId,
         t.created_at AS createdAt, t.updated_at AS updatedAt,
         t.first_response_at AS firstResponseAt, t.closed_at AS closedAt,
         c.name AS customerName, c.company AS customerCompany,
         c.initials AS customerInitials, c.color AS customerColor,
         a.name AS agentName, a.initials AS agentInitials, a.color AS agentColor,
         (SELECT COUNT(*) FROM messages m WHERE m.ticket_id = t.id) AS messageCount,
         (SELECT MIN(ap.scheduled_at) FROM appointments ap
           WHERE ap.ticket_id = t.id AND ap.status = 'SCHEDULED') AS nextAppointmentAt
    FROM tickets t
    JOIN users c ON c.id = t.customer_id
    LEFT JOIN users a ON a.id = t.agent_id
`;

export const STATUS_LABEL: Record<Status, string> = {
  OPEN: "Open",
  PENDING: "Pending",
  CLOSED: "Closed",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
};

const TRANSITIONS: Record<Status, Status[]> = {
  OPEN: ["PENDING", "CLOSED"],
  PENDING: ["OPEN", "CLOSED"],
  CLOSED: ["OPEN"],
};

export function allowedTransitions(from: Status): Status[] {
  return TRANSITIONS[from];
}

export function canTransition(from: Status, to: Status): boolean {
  return TRANSITIONS[from].includes(to);
}

function notify(ticketId: string, type: string): void {
  publish({ channel: `ticket:${ticketId}`, type, ticketId });
  publish({ channel: "inbox", type, ticketId });
}

export function listAgents(): User[] {
  return db
    .prepare(
      `SELECT id, name, email, role, company, initials, color
         FROM users WHERE role = 'AGENT' ORDER BY name`,
    )
    .all() as User[];
}

export function listCustomers(): User[] {
  return db
    .prepare(
      `SELECT id, name, email, role, company, initials, color
         FROM users WHERE role = 'CUSTOMER' ORDER BY name`,
    )
    .all() as User[];
}

export type TicketSort = "updated" | "newest" | "priority";

export function listTickets(
  opts: {
    customerId?: string;
    status?: Status;
    priority?: Priority;
    agentId?: string;
    awaitingFirstReply?: boolean;
    query?: string;
    sort?: TicketSort;
  } = {},
): Ticket[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.customerId) {
    where.push("t.customer_id = ?");
    params.push(opts.customerId);
  }
  if (opts.status) {
    where.push("t.status = ?");
    params.push(opts.status);
  }
  if (opts.priority) {
    where.push("t.priority = ?");
    params.push(opts.priority);
  }
  if (opts.agentId === "UNASSIGNED") {
    where.push("t.agent_id IS NULL");
  } else if (opts.agentId) {
    where.push("t.agent_id = ?");
    params.push(opts.agentId);
  }
  if (opts.awaitingFirstReply) {
    where.push("t.status != 'CLOSED' AND t.first_response_at IS NULL");
  }
  if (opts.query) {
    const q = opts.query.trim();
    if (q) {
      const refNum = Number(q.replace(/^#/, ""));
      const like = `%${q}%`;
      if (!Number.isNaN(refNum) && Number.isInteger(refNum)) {
        where.push(
          "(t.ref = ? OR t.subject LIKE ? OR COALESCE(t.condition, '') LIKE ? OR COALESCE(t.symptoms, '') LIKE ? OR c.name LIKE ? OR COALESCE(c.company, '') LIKE ?)",
        );
        params.push(refNum, like, like, like, like, like);
      } else {
        where.push(
          "(t.subject LIKE ? OR COALESCE(t.condition, '') LIKE ? OR COALESCE(t.symptoms, '') LIKE ? OR c.name LIKE ? OR COALESCE(c.company, '') LIKE ?)",
        );
        params.push(like, like, like, like, like);
      }
    }
  }

  let orderBy = "t.updated_at DESC";
  if (opts.sort === "newest") {
    orderBy = "t.created_at DESC";
  } else if (opts.sort === "priority") {
    orderBy = "CASE t.priority WHEN 'HIGH' THEN 0 WHEN 'NORMAL' THEN 1 ELSE 2 END ASC, t.updated_at DESC";
  }

  const sql = `${TICKET_SELECT}
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY ${orderBy}`;
  return db.prepare(sql).all(...params) as Ticket[];
}

export function getOpenTicketCount(): number {
  const row = db
    .prepare("SELECT COUNT(*) AS count FROM tickets WHERE status = 'OPEN'")
    .get() as { count: number };
  return row.count;
}

export type AgentLoad = {
  id: string;
  name: string;
  initials: string;
  color: string;
  openCount: number;
  pendingCount: number;
  activeCount: number;
};

export function getAgentLoads(): AgentLoad[] {
  return db
    .prepare(
      `SELECT u.id, u.name, u.initials, u.color,
              COALESCE(SUM(CASE WHEN t.status = 'OPEN' THEN 1 ELSE 0 END), 0) AS openCount,
              COALESCE(SUM(CASE WHEN t.status = 'PENDING' THEN 1 ELSE 0 END), 0) AS pendingCount,
              COALESCE(SUM(CASE WHEN t.status != 'CLOSED' THEN 1 ELSE 0 END), 0) AS activeCount
         FROM users u
         LEFT JOIN tickets t ON t.agent_id = u.id
        WHERE u.role = 'AGENT'
        GROUP BY u.id
        ORDER BY activeCount ASC, u.name ASC`,
    )
    .all() as AgentLoad[];
}

export function getTicket(ticketId: string): Ticket | null {
  const row = db.prepare(`${TICKET_SELECT} WHERE t.id = ?`).get(ticketId) as Ticket | undefined;
  return row ?? null;
}

export function getMessages(ticketId: string): Message[] {
  return db
    .prepare(
      `SELECT m.id, m.ticket_id AS ticketId, m.body, m.kind,
              m.created_at AS createdAt,
              m.author_id AS authorId, u.name AS authorName, u.role AS authorRole,
              u.initials AS authorInitials, u.color AS authorColor
         FROM messages m
         JOIN users u ON u.id = m.author_id
        WHERE m.ticket_id = ?
        ORDER BY m.created_at ASC`,
    )
    .all(ticketId) as Message[];
}

export function getEvents(ticketId: string): TicketEvent[] {
  return db
    .prepare(
      `SELECT e.id, e.type, e.detail, e.created_at AS createdAt, u.name AS actorName
         FROM events e
         LEFT JOIN users u ON u.id = e.actor_id
        WHERE e.ticket_id = ?
        ORDER BY e.created_at ASC`,
    )
    .all(ticketId) as TicketEvent[];
}

function recordEvent(ticketId: string, actorId: string | null, type: string, detail: string | null) {
  db.prepare(
    "INSERT INTO events (id, ticket_id, actor_id, type, detail, created_at) VALUES (?, ?, ?, ?, ?, ?)",
  ).run(id(), ticketId, actorId, type, detail, now());
}

/** Fewest open tickets first, then oldest agent. Returns null when no agents exist. */
function pickAgent(): string | null {
  const row = db
    .prepare(
      `SELECT u.id,
              (SELECT COUNT(*) FROM tickets t
                WHERE t.agent_id = u.id AND t.status != 'CLOSED') AS load
         FROM users u
        WHERE u.role = 'AGENT'
        ORDER BY load ASC, u.created_at ASC, u.name ASC
        LIMIT 1`,
    )
    .get() as { id: string } | undefined;
  return row?.id ?? null;
}

export function createTicket(input: {
  subject: string;
  condition?: string;
  symptoms?: string;
  onset?: string;
  body: string;
  priority: Priority;
  customerId: string;
}): { ticketId: string; agentId: string | null } {
  const subject = input.subject.trim();
  const condition = input.condition?.trim() || null;
  const symptoms = input.symptoms?.trim() || null;
  const onset = input.onset?.trim() || null;
  const body = input.body.trim();
  if (subject.length < 3) throw new Error("Add a subject with at least 3 characters.");
  if (subject.length > 140) throw new Error("Keep the subject under 140 characters.");
  if (body.length < 1) throw new Error("Add a description of your symptoms.");
  if (body.length > 5000) throw new Error("Keep the description under 5,000 characters.");

  return tx(() => {
    const agentId = pickAgent();
    const ticketId = id();
    const at = now();
    const ref = (
      db.prepare("SELECT COALESCE(MAX(ref), 1040) + 1 AS next FROM tickets").get() as {
        next: number;
      }
    ).next;

    db.prepare(
      `INSERT INTO tickets (id, ref, subject, condition, symptoms, onset, status, priority, customer_id, agent_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?)`,
    ).run(ticketId, ref, subject, condition, symptoms, onset, input.priority, input.customerId, agentId, at, at);

    db.prepare(
      "INSERT INTO messages (id, ticket_id, author_id, body, kind, created_at) VALUES (?, ?, ?, ?, 'reply', ?)",
    ).run(id(), ticketId, input.customerId, body, at);

    recordEvent(ticketId, input.customerId, "created", null);
    if (agentId) {
      const agent = db.prepare("SELECT name FROM users WHERE id = ?").get(agentId) as { name: string };
      recordEvent(ticketId, null, "assigned", agent.name);
    }
    notify(ticketId, "ticket.created");
    return { ticketId, agentId };
  });
}

export function addMessage(input: {
  ticketId: string;
  authorId: string;
  authorRole: "AGENT" | "CUSTOMER";
  body: string;
  kind: "reply" | "note";
  closeAfterReply?: boolean;
}): void {
  const body = input.body.trim();
  if (!body) throw new Error("Write a message before sending.");
  if (body.length > 5000) throw new Error("Keep the message under 5,000 characters.");

  const ticket = db
    .prepare("SELECT id, status, first_response_at AS firstResponseAt FROM tickets WHERE id = ?")
    .get(input.ticketId) as { id: string; status: Status; firstResponseAt: number | null } | undefined;
  if (!ticket) throw new Error("Ticket not found.");

  tx(() => {
    const at = now();
    db.prepare(
      "INSERT INTO messages (id, ticket_id, author_id, body, kind, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    ).run(id(), input.ticketId, input.authorId, body, input.kind, at);

    let nextStatus: Status | null = null;
    let firstResponse: number | null = ticket.firstResponseAt;

    if (input.kind === "reply") {
      if (input.authorRole === "AGENT") {
        if (input.closeAfterReply && ticket.status !== "CLOSED") {
          nextStatus = "CLOSED";
        } else if (ticket.status === "OPEN") {
          nextStatus = "PENDING";
        }
        if (firstResponse === null) firstResponse = at;
      } else if (ticket.status !== "OPEN") {
        nextStatus = "OPEN";
      }
    }

    if (nextStatus) {
      db.prepare(
        "UPDATE tickets SET updated_at = ?, status = ?, first_response_at = ?, closed_at = ? WHERE id = ?",
      ).run(at, nextStatus, firstResponse, nextStatus === "CLOSED" ? at : null, input.ticketId);
    } else {
      db.prepare("UPDATE tickets SET updated_at = ?, first_response_at = ? WHERE id = ?").run(
        at,
        firstResponse,
        input.ticketId,
      );
    }

    if (nextStatus && nextStatus !== ticket.status) {
      recordEvent(
        input.ticketId,
        input.authorId,
        "status",
        `${STATUS_LABEL[ticket.status]} to ${STATUS_LABEL[nextStatus]}`,
      );
    }
    recordEvent(
      input.ticketId,
      input.authorId,
      input.kind === "note" ? "note" : "reply",
      null,
    );
    notify(input.ticketId, "message.created");
  });
}

export function changeStatus(input: {
  ticketId: string;
  actorId: string;
  to: Status;
}): void {
  const ticket = db
    .prepare("SELECT id, status FROM tickets WHERE id = ?")
    .get(input.ticketId) as { id: string; status: Status } | undefined;
  if (!ticket) throw new Error("Ticket not found.");
  if (ticket.status === input.to) return;
  if (!canTransition(ticket.status, input.to)) {
    throw new Error(`Cannot move a ${STATUS_LABEL[ticket.status].toLowerCase()} ticket to ${STATUS_LABEL[input.to].toLowerCase()}.`);
  }

  tx(() => {
    const at = now();
    db.prepare("UPDATE tickets SET status = ?, updated_at = ?, closed_at = ? WHERE id = ?").run(
      input.to,
      at,
      input.to === "CLOSED" ? at : null,
      input.ticketId,
    );
    recordEvent(
      input.ticketId,
      input.actorId,
      "status",
      `${STATUS_LABEL[ticket.status]} to ${STATUS_LABEL[input.to]}`,
    );
    notify(input.ticketId, "ticket.updated");
  });
}

export function assignTicket(input: { ticketId: string; actorId: string; agentId: string }): void {
  const agent = db
    .prepare("SELECT id, name, role FROM users WHERE id = ?")
    .get(input.agentId) as { id: string; name: string; role: string } | undefined;
  if (!agent || agent.role !== "AGENT") throw new Error("Pick an agent to assign.");
  const ticket = db.prepare("SELECT id FROM tickets WHERE id = ?").get(input.ticketId);
  if (!ticket) throw new Error("Ticket not found.");

  tx(() => {
    db.prepare("UPDATE tickets SET agent_id = ?, updated_at = ? WHERE id = ?").run(
      agent.id,
      now(),
      input.ticketId,
    );
    recordEvent(input.ticketId, input.actorId, "assigned", agent.name);
    notify(input.ticketId, "ticket.updated");
  });
}

export function changePriority(input: {
  ticketId: string;
  actorId: string;
  priority: Priority;
}): void {
  const ticket = db
    .prepare("SELECT id, priority FROM tickets WHERE id = ?")
    .get(input.ticketId) as { id: string; priority: Priority } | undefined;
  if (!ticket) throw new Error("Ticket not found.");
  if (ticket.priority === input.priority) return;

  tx(() => {
    db.prepare("UPDATE tickets SET priority = ?, updated_at = ? WHERE id = ?").run(
      input.priority,
      now(),
      input.ticketId,
    );
    recordEvent(
      input.ticketId,
      input.actorId,
      "priority",
      `${PRIORITY_LABEL[ticket.priority]} to ${PRIORITY_LABEL[input.priority]}`,
    );
    notify(input.ticketId, "ticket.updated");
  });
}

export function saveDoctorAdvice(input: {
  ticketId: string;
  actorId: string;
  advice: string;
}): void {
  const advice = input.advice.trim();
  if (advice.length > 5000) throw new Error("Keep advice under 5,000 characters.");

  const ticket = db.prepare("SELECT id FROM tickets WHERE id = ?").get(input.ticketId);
  if (!ticket) throw new Error("Ticket not found.");

  tx(() => {
    db.prepare("UPDATE tickets SET doctor_advice = ?, updated_at = ? WHERE id = ?").run(
      advice || null,
      now(),
      input.ticketId,
    );
    recordEvent(
      input.ticketId,
      input.actorId,
      "advice",
      advice ? "Doctor updated care plan & advice" : "Doctor cleared advice",
    );
    notify(input.ticketId, "ticket.updated");
  });
}

const APPOINTMENT_SELECT = `
  SELECT ap.id, ap.ticket_id AS ticketId, t.ref AS ticketRef, t.subject AS ticketSubject,
         t.condition, t.symptoms,
         ap.patient_id AS patientId, p.name AS patientName,
         p.initials AS patientInitials, p.color AS patientColor,
         ap.doctor_id AS doctorId, d.name AS doctorName, d.company AS doctorSpecialty,
         d.initials AS doctorInitials, d.color AS doctorColor,
         ap.scheduled_at AS scheduledAt, ap.duration_minutes AS durationMinutes,
         ap.meet_url AS meetUrl, ap.status, ap.notes, ap.created_at AS createdAt
    FROM appointments ap
    JOIN tickets t ON t.id = ap.ticket_id
    JOIN users p ON p.id = ap.patient_id
    JOIN users d ON d.id = ap.doctor_id
`;

export function listAppointments(
  opts: { patientId?: string; doctorId?: string; status?: AppointmentStatus } = {},
): Appointment[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.patientId) {
    where.push("ap.patient_id = ?");
    params.push(opts.patientId);
  }
  if (opts.doctorId) {
    where.push("ap.doctor_id = ?");
    params.push(opts.doctorId);
  }
  if (opts.status) {
    where.push("ap.status = ?");
    params.push(opts.status);
  }
  const sql = `${APPOINTMENT_SELECT}
    ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
    ORDER BY ap.scheduled_at ASC`;
  return db.prepare(sql).all(...params) as Appointment[];
}

export function listAppointmentsSnapshot(
  opts: { patientId?: string; doctorId?: string; status?: AppointmentStatus } = {},
): { nowMs: number; appointments: Appointment[] } {
  return {
    nowMs: now(),
    appointments: listAppointments(opts),
  };
}

export function getTicketAppointment(ticketId: string): Appointment | null {
  const row = db
    .prepare(
      `${APPOINTMENT_SELECT}
       WHERE ap.ticket_id = ? AND ap.status != 'CANCELLED'
       ORDER BY ap.scheduled_at DESC
       LIMIT 1`,
    )
    .get(ticketId) as Appointment | undefined;
  return row ?? null;
}

export function getUpcomingAppointmentCount(userId: string, role: Role): number {
  const col = role === "AGENT" ? "doctor_id" : "patient_id";
  const row = db
    .prepare(
      `SELECT COUNT(*) AS count FROM appointments
        WHERE ${col} = ? AND status = 'SCHEDULED' AND scheduled_at + duration_minutes * 60000 > ?`,
    )
    .get(userId, now()) as { count: number };
  return row.count;
}

export function scheduleAppointment(input: {
  ticketId: string;
  doctorId: string;
  scheduledAt: number;
  durationMinutes: number;
  meetUrl?: string;
  notes?: string;
}): void {
  const ticket = db
    .prepare("SELECT id, ref, customer_id AS customerId FROM tickets WHERE id = ?")
    .get(input.ticketId) as { id: string; ref: number; customerId: string } | undefined;
  if (!ticket) throw new Error("Consultation ticket not found.");
  if (!Number.isFinite(input.scheduledAt)) throw new Error("Pick a valid date and time.");

  const duration = Math.min(Math.max(input.durationMinutes || 25, 10), 120);
  const rawUrl = input.meetUrl?.trim();
  const meetUrl = rawUrl || `https://meet.google.com/rel-care-${ticket.ref}`;
  const notes = input.notes?.trim() || null;

  tx(() => {
    // Cancel any previous scheduled appointment on this ticket when rescheduling.
    db.prepare(
      "UPDATE appointments SET status = 'CANCELLED' WHERE ticket_id = ? AND status = 'SCHEDULED'",
    ).run(input.ticketId);

    db.prepare(
      `INSERT INTO appointments (id, ticket_id, patient_id, doctor_id, scheduled_at, duration_minutes, meet_url, status, notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'SCHEDULED', ?, ?)`,
    ).run(
      id(),
      input.ticketId,
      ticket.customerId,
      input.doctorId,
      input.scheduledAt,
      duration,
      meetUrl,
      notes,
      now(),
    );

    db.prepare("UPDATE tickets SET updated_at = ? WHERE id = ?").run(now(), input.ticketId);
    recordEvent(input.ticketId, input.doctorId, "appointment", `Video consult (${duration}m)`);
    notify(input.ticketId, "ticket.updated");
  });
}

export function updateAppointmentStatus(input: {
  appointmentId: string;
  actorId: string;
  status: AppointmentStatus;
}): void {
  const ap = db
    .prepare("SELECT id, ticket_id AS ticketId FROM appointments WHERE id = ?")
    .get(input.appointmentId) as { id: string; ticketId: string } | undefined;
  if (!ap) throw new Error("Appointment not found.");

  tx(() => {
    db.prepare("UPDATE appointments SET status = ? WHERE id = ?").run(input.status, input.appointmentId);
    recordEvent(
      ap.ticketId,
      input.actorId,
      "appointment",
      input.status === "COMPLETED" ? "Consultation completed" : "Appointment cancelled",
    );
    notify(ap.ticketId, "ticket.updated");
  });
}

export type DayPoint = { key: string; label: string; avgMinutes: number | null; count: number };

export type DeskStats = {
  open: number;
  pending: number;
  awaitingFirstReply: number;
  avgFirstReplyMinutes: number | null;
  closedLast7: number;
  series: DayPoint[];
};

export function getDeskStats(): DeskStats {
  const counts = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) AS open,
         SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status != 'CLOSED' AND first_response_at IS NULL THEN 1 ELSE 0 END) AS awaiting,
         AVG(CASE WHEN first_response_at IS NOT NULL AND first_response_at > ? THEN
               (first_response_at - created_at) / 60000.0 END) AS avgFirst,
         SUM(CASE WHEN status = 'CLOSED' AND closed_at > ? THEN 1 ELSE 0 END) AS closedRecent
       FROM tickets`,
    )
    .get(now() - 7 * DAY, now() - 7 * DAY) as {
    open: number | null;
    pending: number | null;
    awaiting: number | null;
    avgFirst: number | null;
    closedRecent: number | null;
  };

  const since = now() - 7 * DAY;
  const rows = db
    .prepare(
      `SELECT first_response_at AS at,
              (first_response_at - created_at) / 60000.0 AS minutes
         FROM tickets
        WHERE first_response_at IS NOT NULL AND first_response_at > ?`,
    )
    .all(since) as { at: number; minutes: number }[];

  const buckets = new Map<string, number[]>();
  for (const row of rows) {
    const key = dayKey(row.at);
    const list = buckets.get(key) ?? [];
    list.push(row.minutes);
    buckets.set(key, list);
  }

  const series: DayPoint[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(now() - i * DAY);
    const key = dayKey(date.getTime());
    const values = buckets.get(key) ?? [];
    series.push({
      key,
      label: date.toLocaleDateString("en-US", { weekday: "short" }),
      avgMinutes: values.length
        ? Math.round(values.reduce((sum, v) => sum + v, 0) / values.length)
        : null,
      count: values.length,
    });
  }

  return {
    open: counts.open ?? 0,
    pending: counts.pending ?? 0,
    awaitingFirstReply: counts.awaiting ?? 0,
    avgFirstReplyMinutes: counts.avgFirst === null ? null : Math.round(counts.avgFirst),
    closedLast7: counts.closedRecent ?? 0,
    series,
  };
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

import type Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import type { AppointmentStatus, Priority, Status } from "./types";

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

type SeedUser = {
  key: string;
  name: string;
  email: string;
  role: "AGENT" | "CUSTOMER";
  company: string | null;
  initials: string;
  color: string;
};

const USERS: SeedUser[] = [
  { key: "dana", name: "Dr. Dana Whitfield", email: "dana@relay.dev", role: "AGENT", company: "Internal Medicine", initials: "DW", color: "#0f766e" },
  { key: "marcus", name: "Dr. Marcus Reed", email: "marcus@relay.dev", role: "AGENT", company: "Family & Urgent Care", initials: "MR", color: "#4f46e5" },
  { key: "alex", name: "Alex Chen", email: "alex@northwind.co", role: "CUSTOMER", company: "Care Plus · Age 34", initials: "AC", color: "#1d4ed8" },
  { key: "priya", name: "Priya Nair", email: "priya@loopstudio.io", role: "CUSTOMER", company: "Care Standard · Age 29", initials: "PN", color: "#be123c" },
  { key: "tom", name: "Tom Okafor", email: "tom@brackenhealth.com", role: "CUSTOMER", company: "Care Plus · Age 41", initials: "TO", color: "#b45309" },
];

type SeedAppointment = {
  offsetMs: number;
  durationMinutes: number;
  meetUrl: string;
  status: AppointmentStatus;
  notes?: string;
};

type SeedTicket = {
  ref: number;
  subject: string;
  condition: string;
  symptoms: string;
  onset: string;
  doctorAdvice?: string;
  status: Status;
  priority: Priority;
  customer: string;
  agent: string;
  createdAgo: number;
  messages: { author: string; body: string; kind?: "reply" | "note"; after: number }[];
  appointment?: SeedAppointment;
};

const TICKETS: SeedTicket[] = [
  {
    ref: 1054,
    subject: "Persistent high fever and dry cough since Tuesday",
    condition: "Acute Respiratory Infection",
    symptoms: "Fever (101.8°F), dry cough, body aches, mild fatigue",
    onset: "3 days",
    status: "OPEN",
    priority: "HIGH",
    customer: "tom",
    agent: "marcus",
    createdAgo: 34 * MIN,
    messages: [
      {
        author: "tom",
        body: "I have had a fever around 101.8°F since Tuesday evening along with a persistent dry cough and body aches. Paracetamol brings the temperature down for a few hours, then it climbs back up.\n\nNo shortness of breath, but I feel very drained. Can we do a quick video consult today?",
        after: 0,
      },
    ],
    appointment: {
      offsetMs: 12 * MIN,
      durationMinutes: 25,
      meetUrl: "https://meet.google.com/rel-care-1054",
      status: "SCHEDULED",
      notes: "Urgent fever & respiratory triage video call",
    },
  },
  {
    ref: 1053,
    subject: "Recurring throbbing migraine with light sensitivity",
    condition: "Migraine / Severe Headache",
    symptoms: "One-sided throbbing pain, photophobia, mild nausea",
    onset: "4 days",
    doctorAdvice:
      "1. Rest in a dark, quiet room during onset.\n2. Take Sumatriptan 50mg at the first sign of aura/pain (max 2 doses in 24h).\n3. Stay hydrated (2.5L water/day) and avoid screen glare for 48 hours.\n4. Join our follow-up video check if pain persists past Friday.",
    status: "OPEN",
    priority: "HIGH",
    customer: "priya",
    agent: "dana",
    createdAgo: 2 * HOUR,
    messages: [
      {
        author: "priya",
        body: "I've been getting intense throbbing pain behind my left eye every afternoon for the last 4 days. Bright screens make it much worse and I feel slightly nauseous.\n\nIbuprofen barely touches it.",
        after: 0,
      },
      {
        author: "dana",
        body: "Thanks for sharing the details, Priya. Based on the unilateral throbbing pain and light sensitivity, this fits classic migraine.\n\nI've added initial care instructions in the Doctor's Advice panel and scheduled a 25-minute video consultation so we can review your triggers and prescription options.",
        after: 42 * MIN,
      },
      {
        author: "priya",
        body: "Thank you Dr. Whitfield! I've also noticed my neck feels stiff right before the headache starts. I'll join the Meet link on time.",
        after: 88 * MIN,
      },
    ],
    appointment: {
      offsetMs: 3 * HOUR,
      durationMinutes: 25,
      meetUrl: "https://meet.google.com/rel-care-1053",
      status: "SCHEDULED",
      notes: "Migraine evaluation & preventive plan",
    },
  },
  {
    ref: 1052,
    subject: "Itchy red rash on forearms after starting new detergent",
    condition: "Contact Dermatitis / Skin Rash",
    symptoms: "Raised red patches, itching, mild dryness on both forearms",
    onset: "2 days",
    status: "OPEN",
    priority: "NORMAL",
    customer: "alex",
    agent: "dana",
    createdAgo: 7 * HOUR,
    messages: [
      {
        author: "alex",
        body: "Two days ago I noticed itchy red patches on both forearms. I switched laundry detergent earlier this week. There is no swelling or trouble breathing, just annoying itching at night.",
        after: 0,
      },
    ],
  },
  {
    ref: 1051,
    subject: "Lower back stiffness and pain radiating to left hip",
    condition: "Lumbar Muscle Strain",
    symptoms: "Dull ache in lower back, stiffness in morning, mild hip tightness",
    onset: "1 week",
    doctorAdvice:
      "Apply a warm compress for 15 minutes twice daily. Gentle walking is encouraged; avoid heavy lifting or deep twisting for 7 days. Take Ibuprofen 400mg with food if needed.",
    status: "PENDING",
    priority: "NORMAL",
    customer: "alex",
    agent: "marcus",
    createdAgo: 26 * HOUR,
    messages: [
      {
        author: "alex",
        body: "I strained my lower back lifting boxes last weekend. Morning stiffness lasts about 30 minutes and occasionally radiates toward my left hip. No numbness or tingling in my legs.",
        after: 0,
      },
      {
        author: "marcus",
        body: "Good to hear there is no numbness or leg weakness—that makes nerve compression less likely.\n\nI've written a 7-day recovery plan in the Advice panel. Let's check in via video tomorrow to review your range of motion.",
        after: 63 * MIN,
      },
    ],
    appointment: {
      offsetMs: 1 * DAY + 2 * HOUR,
      durationMinutes: 20,
      meetUrl: "https://meet.google.com/rel-care-1051",
      status: "SCHEDULED",
      notes: "Back mobility & recovery check-in",
    },
  },
  {
    ref: 1050,
    subject: "Seasonal allergies causing morning sinus pressure",
    condition: "Allergic Rhinitis",
    symptoms: "Sneezing, nasal congestion, watery eyes, sinus pressure",
    onset: "2 weeks",
    doctorAdvice:
      "Start Cetirizine 10mg once daily in the morning and Fluticasone nasal spray (2 sprays per nostril daily). Keep bedroom windows closed during high pollen mornings.",
    status: "PENDING",
    priority: "LOW",
    customer: "priya",
    agent: "dana",
    createdAgo: 2 * DAY,
    messages: [
      {
        author: "priya",
        body: "Every morning I wake up with blocked sinuses and itchy eyes. It eases up by afternoon but comes right back the next day.",
        after: 0,
      },
      {
        author: "dana",
        body: "I've updated your care plan with a daily non-drowsy antihistamine and steroid nasal spray. Try this for 5 days and reply here if congestion continues.",
        after: 31 * MIN,
      },
    ],
  },
  {
    ref: 1049,
    subject: "Mild acid reflux and burning sensation after dinner",
    condition: "Gastroesophageal Reflux (GERD)",
    symptoms: "Heartburn after meals, sour taste, mild bloating",
    onset: "10 days",
    doctorAdvice:
      "Take Omeprazole 20mg 30 minutes before breakfast for 14 days. Avoid lying down within 3 hours of eating and reduce spicy/acidic evening meals.",
    status: "PENDING",
    priority: "NORMAL",
    customer: "tom",
    agent: "marcus",
    createdAgo: 3 * DAY,
    messages: [
      {
        author: "tom",
        body: "I've been getting heartburn most evenings after dinner, especially when I lie down. Antacids help for about an hour.",
        after: 0,
      },
      {
        author: "marcus",
        body: "Classic reflux pattern, Tom. I've added a 14-day Omeprazole protocol and meal timing tips in your Doctor's Advice card.",
        after: 44 * MIN,
      },
      {
        author: "marcus",
        body: "Patient has no alarm symptoms (no dysphagia or weight loss). Re-evaluate in 2 weeks.",
        kind: "note",
        after: 46 * MIN,
      },
    ],
  },
  {
    ref: 1048,
    subject: "Follow-up blood pressure readings review",
    condition: "Hypertension Follow-Up",
    symptoms: "Home BP averaging 128/82 mmHg, no dizziness or headaches",
    onset: "Routine check",
    doctorAdvice:
      "Readings look well controlled on current dose. Continue morning measurements 3x/week and maintain low-sodium diet.",
    status: "CLOSED",
    priority: "LOW",
    customer: "tom",
    agent: "dana",
    createdAgo: 5 * DAY,
    messages: [
      {
        author: "tom",
        body: "Sharing my last two weeks of morning blood pressure logs: averaging 128/82 mmHg. Feeling great overall.",
        after: 0,
      },
      {
        author: "dana",
        body: "Those numbers are right in target range, Tom. Keep up the current routine and we'll check again next month.",
        after: 22 * MIN,
      },
    ],
    appointment: {
      offsetMs: -4 * DAY,
      durationMinutes: 15,
      meetUrl: "https://meet.google.com/rel-care-1048",
      status: "COMPLETED",
      notes: "Completed BP review call",
    },
  },
  {
    ref: 1047,
    subject: "Sore throat and mild ear fullness",
    condition: "Viral Pharyngitis",
    symptoms: "Scratchy throat, mild ear pressure, no fever",
    onset: "2 days",
    doctorAdvice:
      "Warm salt-water gargles 3x/day, honey-lemon tea, and throat lozenges. Likely viral; no antibiotics needed unless fever develops.",
    status: "CLOSED",
    priority: "LOW",
    customer: "alex",
    agent: "marcus",
    createdAgo: 6 * DAY,
    messages: [
      {
        author: "alex",
        body: "My throat has been scratchy since yesterday morning and my ears feel slightly plugged when swallowing.",
        after: 0,
      },
      {
        author: "marcus",
        body: "This looks like a mild viral throat irritation. Follow the supportive care plan in the Advice box and let us know if a high fever appears.",
        after: 19 * MIN,
      },
      {
        author: "alex",
        body: "Feeling much better today, thank you!",
        after: 18 * HOUR,
      },
    ],
  },
];

export function seedIfEmpty(conn: Database.Database): void {
  // Take the write lock before checking whether the database is empty. Next.js
  // evaluates this module in several processes at once during a build (and
  // serverless hosts can start several instances at once), so a plain
  // check-then-insert lets two of them seed the same file.
  conn.transaction(() => {
    const existing = conn.prepare("SELECT COUNT(*) AS count FROM users").get() as { count: number };
    if (existing.count > 0) return;

    seed(conn);
  }).immediate();
}

function seed(conn: Database.Database): void {
  const nowMs = Date.now();
  const hash = bcrypt.hashSync("demo1234", 10);
  const userIds = new Map<string, string>();

  const insertUser = conn.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, company, initials, color, created_at)
     VALUES (@id, @name, @email, @password_hash, @role, @company, @initials, @color, @created_at)`,
  );

  const insertTicket = conn.prepare(
    `INSERT INTO tickets (id, ref, subject, condition, symptoms, onset, doctor_advice, status, priority, customer_id, agent_id, created_at, updated_at, first_response_at, closed_at)
     VALUES (@id, @ref, @subject, @condition, @symptoms, @onset, @doctor_advice, @status, @priority, @customer_id, @agent_id, @created_at, @updated_at, @first_response_at, @closed_at)`,
  );

  const insertMessage = conn.prepare(
    `INSERT INTO messages (id, ticket_id, author_id, body, kind, created_at)
     VALUES (@id, @ticket_id, @author_id, @body, @kind, @created_at)`,
  );

  const insertEvent = conn.prepare(
    `INSERT INTO events (id, ticket_id, actor_id, type, detail, created_at)
     VALUES (@id, @ticket_id, @actor_id, @type, @detail, @created_at)`,
  );

  const insertAppointment = conn.prepare(
    `INSERT INTO appointments (id, ticket_id, patient_id, doctor_id, scheduled_at, duration_minutes, meet_url, status, notes, created_at)
     VALUES (@id, @ticket_id, @patient_id, @doctor_id, @scheduled_at, @duration_minutes, @meet_url, @status, @notes, @created_at)`,
  );

  conn.transaction(() => {
    USERS.forEach((user, index) => {
      const userId = crypto.randomUUID();
      userIds.set(user.key, userId);
      insertUser.run({
        id: userId,
        name: user.name,
        email: user.email,
        password_hash: hash,
        role: user.role,
        company: user.company,
        initials: user.initials,
        color: user.color,
        // Distinct join dates keep agent seniority deterministic (oldest first).
        created_at: nowMs - (120 - index) * DAY,
      });
    });

    for (const seed of TICKETS) {
      const ticketId = crypto.randomUUID();
      const createdAt = nowMs - seed.createdAgo;
      const last = seed.messages[seed.messages.length - 1];
      const lastMessageAt = createdAt + last.after;
      const closedAt = seed.status === "CLOSED" ? lastMessageAt + 30 * MIN : null;
      const lastActivityAt = Math.max(
        lastMessageAt,
        closedAt ?? 0,
        createdAt + MIN,
        seed.appointment ? createdAt + 10 * MIN : 0,
      );
      const firstAgentReply = seed.messages.find(
        (m) => (m.author === "dana" || m.author === "marcus") && (m.kind ?? "reply") === "reply",
      );
      const firstResponseAt = firstAgentReply ? createdAt + firstAgentReply.after : null;

      insertTicket.run({
        id: ticketId,
        ref: seed.ref,
        subject: seed.subject,
        condition: seed.condition,
        symptoms: seed.symptoms,
        onset: seed.onset,
        doctor_advice: seed.doctorAdvice ?? null,
        status: seed.status,
        priority: seed.priority,
        customer_id: userIds.get(seed.customer),
        agent_id: userIds.get(seed.agent),
        created_at: createdAt,
        updated_at: lastActivityAt,
        first_response_at: firstResponseAt,
        closed_at: closedAt,
      });

      insertEvent.run({
        id: crypto.randomUUID(),
        ticket_id: ticketId,
        actor_id: userIds.get(seed.customer),
        type: "created",
        detail: null,
        created_at: createdAt,
      });

      insertEvent.run({
        id: crypto.randomUUID(),
        ticket_id: ticketId,
        actor_id: null,
        type: "assigned",
        detail: seed.agent === "dana" ? "Dr. Dana Whitfield" : "Dr. Marcus Reed",
        created_at: createdAt + MIN,
      });

      for (const message of seed.messages) {
        insertMessage.run({
          id: crypto.randomUUID(),
          ticket_id: ticketId,
          author_id: userIds.get(message.author),
          body: message.body,
          kind: message.kind ?? "reply",
          created_at: createdAt + message.after,
        });
      }

      if (seed.appointment) {
        insertAppointment.run({
          id: crypto.randomUUID(),
          ticket_id: ticketId,
          patient_id: userIds.get(seed.customer),
          doctor_id: userIds.get(seed.agent),
          scheduled_at: nowMs + seed.appointment.offsetMs,
          duration_minutes: seed.appointment.durationMinutes,
          meet_url: seed.appointment.meetUrl,
          status: seed.appointment.status,
          notes: seed.appointment.notes ?? null,
          created_at: createdAt + 10 * MIN,
        });
        insertEvent.run({
          id: crypto.randomUUID(),
          ticket_id: ticketId,
          actor_id: userIds.get(seed.agent),
          type: "appointment",
          detail: `Video consult (${seed.appointment.durationMinutes}m)`,
          created_at: createdAt + 10 * MIN,
        });
      }

      if (seed.status === "PENDING") {
        insertEvent.run({
          id: crypto.randomUUID(),
          ticket_id: ticketId,
          actor_id: userIds.get(seed.agent),
          type: "status",
          detail: "Open to Pending",
          created_at: lastActivityAt,
        });
      }

      if (seed.status === "CLOSED") {
        insertEvent.run({
          id: crypto.randomUUID(),
          ticket_id: ticketId,
          actor_id: userIds.get(seed.agent),
          type: "status",
          detail: "Closed",
          created_at: closedAt ?? lastActivityAt,
        });
      }
    }
  })();
}

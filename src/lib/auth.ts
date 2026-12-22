import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db, id, now } from "./db";
import type { Role, User } from "./types";

const COOKIE = "relay_session";
const SESSION_DAYS = 7;

type UserRow = {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  company: string | null;
  initials: string;
  color: string;
};

function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    company: row.company,
    initials: row.initials,
    color: row.color,
  };
}

export const getSessionUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;

  const row = db
    .prepare(
      `SELECT u.id, u.name, u.email, u.password_hash, u.role, u.company, u.initials, u.color
         FROM sessions s
         JOIN users u ON u.id = s.user_id
        WHERE s.id = ? AND s.expires_at > ?`,
    )
    .get(token, now()) as UserRow | undefined;

  return row ? toUser(row) : null;
});

export async function requireUser(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAgent(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "AGENT") redirect("/tickets");
  return user;
}

export async function signIn(
  email: string,
  password: string,
): Promise<{ user: User } | { error: string }> {
  const row = db
    .prepare(
      `SELECT id, name, email, password_hash, role, company, initials, color
         FROM users WHERE email = ?`,
    )
    .get(email.trim().toLowerCase()) as UserRow | undefined;

  if (!row || !bcrypt.compareSync(password, row.password_hash)) {
    return { error: "Email or password is incorrect." };
  }

  await startSession(row.id);
  return { user: toUser(row) };
}

const AVATAR_COLORS = [
  "#4338ca",
  "#0f766e",
  "#b45309",
  "#be123c",
  "#1d4ed8",
  "#6d28d9",
  "#047857",
];

function makeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export async function registerCustomer(input: {
  name: string;
  email: string;
  password: string;
  company?: string;
}): Promise<{ user: User } | { error: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const company = input.company?.trim() || null;

  if (name.length < 2) return { error: "Enter your full name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (input.password.length < 6) return { error: "Use a password with at least 6 characters." };

  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) return { error: "An account with that email already exists." };

  const userId = id();
  const initials = makeInitials(name);
  const color = AVATAR_COLORS[email.length % AVATAR_COLORS.length];
  const passwordHash = bcrypt.hashSync(input.password, 10);

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, company, initials, color, created_at)
     VALUES (?, ?, ?, ?, 'CUSTOMER', ?, ?, ?, ?)`,
  ).run(userId, name, email, passwordHash, company, initials, color, now());

  await startSession(userId);
  return {
    user: {
      id: userId,
      name,
      email,
      role: "CUSTOMER",
      company,
      initials,
      color,
    },
  };
}

export async function signInAs(userId: string): Promise<{ user: User } | { error: string }> {
  const row = db
    .prepare(
      "SELECT id, name, email, password_hash, role, company, initials, color FROM users WHERE id = ?",
    )
    .get(userId) as UserRow | undefined;
  if (!row) return { error: "That demo account is not available." };

  await startSession(row.id);
  return { user: toUser(row) };
}

async function startSession(userId: string): Promise<void> {
  const token = id();
  const createdAt = now();
  // Expired sessions are never valid again, so clear them out on sign-in.
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(createdAt);
  db.prepare(
    "INSERT INTO sessions (id, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
  ).run(token, userId, createdAt, createdAt + SESSION_DAYS * 86_400_000);

  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(token);
    store.delete(COOKIE);
  }
}

export function homePath(user: User): string {
  return user.role === "AGENT" ? "/inbox" : "/tickets";
}

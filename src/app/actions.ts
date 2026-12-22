"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  getSessionUser,
  homePath,
  registerCustomer,
  signIn,
  signInAs,
  signOut,
} from "@/lib/auth";
import {
  addMessage,
  assignTicket,
  changePriority,
  changeStatus,
  createTicket,
  getTicket,
  listCustomers,
  saveDoctorAdvice,
  scheduleAppointment,
  updateAppointmentStatus,
} from "@/lib/tickets";
import type { AppointmentStatus, Priority, Status, User } from "@/lib/types";

export type FormState = { error?: string; sentAt?: number };

const PRIORITIES: Priority[] = ["LOW", "NORMAL", "HIGH"];
const STATUSES: Status[] = ["OPEN", "PENDING", "CLOSED"];
const APPOINTMENT_STATUSES: AppointmentStatus[] = ["SCHEDULED", "COMPLETED", "CANCELLED"];

function refreshTicket(ticketId: string): void {
  revalidatePath(`/tickets/${ticketId}`);
  revalidatePath("/tickets");
  revalidatePath("/inbox");
  revalidatePath("/calendar");
}

async function getActor(): Promise<User> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

async function ticketFor(user: User, ticketId: string) {
  const ticket = getTicket(ticketId);
  if (!ticket) throw new Error("That ticket does not exist.");
  if (user.role === "CUSTOMER" && ticket.customerId !== user.id) {
    throw new Error("That ticket does not belong to your account.");
  }
  return ticket;
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const result = await signIn(email, password);
  if ("error" in result) return { error: result.error };

  redirect(homePath(result.user));
}

export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const company = String(formData.get("company") ?? "");
  const password = String(formData.get("password") ?? "");

  const result = await registerCustomer({ name, email, password, company });
  if ("error" in result) return { error: result.error };

  redirect(homePath(result.user));
}

export async function demoLoginAction(formData: FormData): Promise<void> {
  const userId = String(formData.get("userId") ?? "");
  const result = await signInAs(userId);
  if ("error" in result) redirect("/login?error=demo");

  redirect(homePath(result.user));
}

export async function logoutAction(): Promise<void> {
  await signOut();
  redirect("/login");
}

export async function createTicketAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getActor();
  const subject = String(formData.get("subject") ?? "").trim();
  const condition = String(formData.get("condition") ?? "").trim();
  const symptoms = String(formData.get("symptoms") ?? "").trim();
  const onset = String(formData.get("onset") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  const rawPriority = String(formData.get("priority") ?? "NORMAL");
  const priority: Priority = PRIORITIES.includes(rawPriority as Priority)
    ? (rawPriority as Priority)
    : "NORMAL";

  if (subject.length < 3) return { error: "Add a summary of at least 3 characters." };
  if (subject.length > 140) return { error: "Keep the summary under 140 characters." };
  if (body.length < 1) return { error: "Describe your symptoms in the details field." };
  if (body.length > 5000) return { error: "Keep the description under 5,000 characters." };

  let customerId = user.id;
  if (user.role === "AGENT") {
    const requestedCustomerId = String(formData.get("customerId") ?? "").trim();
    if (!requestedCustomerId) {
      return { error: "Select the patient for this consultation." };
    }
    const valid = listCustomers().some((c) => c.id === requestedCustomerId);
    if (!valid) return { error: "Select a valid patient." };
    customerId = requestedCustomerId;
  }

  let ticketId: string;
  try {
    const created = createTicket({
      subject,
      condition,
      symptoms,
      onset,
      body,
      priority,
      customerId,
    });
    ticketId = created.ticketId;
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not create the ticket." };
  }

  revalidatePath("/tickets");
  revalidatePath("/inbox");
  redirect(`/tickets/${ticketId}`);
}

export async function replyAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getActor();
  const ticketId = String(formData.get("ticketId") ?? "");
  const body = String(formData.get("body") ?? "");
  const kind = formData.get("kind") === "note" ? "note" : "reply";
  const closeAfterReply = formData.get("closeAfter") === "1";

  try {
    await ticketFor(user, ticketId);
    if (kind === "note" && user.role !== "AGENT") {
      return { error: "Only agents can write internal notes." };
    }
    addMessage({
      ticketId,
      authorId: user.id,
      authorRole: user.role,
      body,
      kind,
      closeAfterReply: user.role === "AGENT" && kind === "reply" && closeAfterReply,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not send the message." };
  }

  refreshTicket(ticketId);
  return { sentAt: Date.now() };
}

export async function statusAction(formData: FormData): Promise<void> {
  const user = await getActor();
  const ticketId = String(formData.get("ticketId") ?? "");
  const raw = String(formData.get("status") ?? "");
  const to = STATUSES.includes(raw as Status) ? (raw as Status) : null;
  if (!to) return;

  const ticket = await ticketFor(user, ticketId);
  if (user.role === "CUSTOMER" && to !== "CLOSED") return;

  try {
    changeStatus({ ticketId, actorId: user.id, to });
  } catch {
    // A rejected transition leaves the ticket as it is.
  }
  refreshTicket(ticket.id);
}

export async function claimAction(formData: FormData): Promise<void> {
  const user = await getActor();
  if (user.role !== "AGENT") return;
  const ticketId = String(formData.get("ticketId") ?? "");
  const agentId = String(formData.get("agentId") ?? user.id);

  const ticket = await ticketFor(user, ticketId);
  try {
    assignTicket({ ticketId, actorId: user.id, agentId });
  } catch {
    // Ignore invalid assignments.
  }
  refreshTicket(ticket.id);
}

export async function priorityAction(formData: FormData): Promise<void> {
  const user = await getActor();
  if (user.role !== "AGENT") return;
  const ticketId = String(formData.get("ticketId") ?? "");
  const raw = String(formData.get("priority") ?? "");
  const priority = PRIORITIES.includes(raw as Priority) ? (raw as Priority) : null;
  if (!priority) return;

  const ticket = await ticketFor(user, ticketId);
  try {
    changePriority({ ticketId, actorId: user.id, priority });
  } catch {
    // Ignore invalid priority updates.
  }
  refreshTicket(ticket.id);
}

export async function saveAdviceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getActor();
  if (user.role !== "AGENT") return { error: "Only doctors can update medical advice." };
  const ticketId = String(formData.get("ticketId") ?? "");
  const advice = String(formData.get("advice") ?? "");

  try {
    await ticketFor(user, ticketId);
    saveDoctorAdvice({ ticketId, actorId: user.id, advice });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not save advice." };
  }

  refreshTicket(ticketId);
  return { sentAt: Date.now() };
}

export async function scheduleAppointmentAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await getActor();
  if (user.role !== "AGENT") return { error: "Only doctors can schedule appointments." };

  const ticketId = String(formData.get("ticketId") ?? "");
  const dateStr = String(formData.get("date") ?? "");
  const timeStr = String(formData.get("time") ?? "");
  const durationMinutes = Number(formData.get("durationMinutes") ?? 25);
  const meetUrl = String(formData.get("meetUrl") ?? "");
  const notes = String(formData.get("notes") ?? "");

  if (!dateStr || !timeStr) {
    return { error: "Select both a date and time for the consultation." };
  }

  const scheduledAt = new Date(`${dateStr}T${timeStr}`).getTime();
  if (Number.isNaN(scheduledAt)) {
    return { error: "Enter a valid date and time." };
  }

  try {
    await ticketFor(user, ticketId);
    scheduleAppointment({
      ticketId,
      doctorId: user.id,
      scheduledAt,
      durationMinutes,
      meetUrl,
      notes,
    });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not schedule appointment." };
  }

  refreshTicket(ticketId);
  return { sentAt: Date.now() };
}

export async function appointmentStatusAction(formData: FormData): Promise<void> {
  const user = await getActor();
  if (user.role !== "AGENT") return;
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const raw = String(formData.get("status") ?? "");
  const status = APPOINTMENT_STATUSES.includes(raw as AppointmentStatus)
    ? (raw as AppointmentStatus)
    : null;
  if (!appointmentId || !status) return;

  try {
    updateAppointmentStatus({ appointmentId, actorId: user.id, status });
  } catch {
    // Ignore invalid updates.
  }
  revalidatePath("/calendar");
  revalidatePath("/inbox");
  revalidatePath("/tickets");
}

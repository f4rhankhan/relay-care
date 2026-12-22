export type Role = "AGENT" | "CUSTOMER";
export type Status = "OPEN" | "PENDING" | "CLOSED";
export type Priority = "LOW" | "NORMAL" | "HIGH";
export type AppointmentStatus = "SCHEDULED" | "COMPLETED" | "CANCELLED";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  company: string | null;
  initials: string;
  color: string;
};

export type Ticket = {
  id: string;
  ref: number;
  subject: string;
  condition: string | null;
  symptoms: string | null;
  onset: string | null;
  doctorAdvice: string | null;
  status: Status;
  priority: Priority;
  customerId: string;
  agentId: string | null;
  createdAt: number;
  updatedAt: number;
  firstResponseAt: number | null;
  closedAt: number | null;
  customerName: string;
  customerCompany: string | null;
  customerInitials: string;
  customerColor: string;
  agentName: string | null;
  agentInitials: string | null;
  agentColor: string | null;
  messageCount: number;
  nextAppointmentAt: number | null;
};

export type Appointment = {
  id: string;
  ticketId: string;
  ticketRef: number;
  ticketSubject: string;
  condition: string | null;
  symptoms: string | null;
  patientId: string;
  patientName: string;
  patientInitials: string;
  patientColor: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialty: string | null;
  doctorInitials: string;
  doctorColor: string;
  scheduledAt: number;
  durationMinutes: number;
  meetUrl: string;
  status: AppointmentStatus;
  notes: string | null;
  createdAt: number;
};

export type Message = {
  id: string;
  ticketId: string;
  body: string;
  kind: "reply" | "note";
  createdAt: number;
  authorId: string;
  authorName: string;
  authorRole: Role;
  authorInitials: string;
  authorColor: string;
};

export type TicketEvent = {
  id: string;
  type: string;
  detail: string | null;
  createdAt: number;
  actorName: string | null;
};

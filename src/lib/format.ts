const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < MINUTE) return "just now";
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}m ago`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}h ago`;
  if (diff < 7 * DAY) return `${Math.floor(diff / DAY)}d ago`;
  return new Date(ts).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function absoluteTime(ts: number): string {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function clockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fullDate(ts: number): string {
  return new Date(ts).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function duration(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 1) return "<1m";
  if (minutes < 60) return `${minutes}m`;
  const hours = minutes / 60;
  if (hours < 10) return `${hours.toFixed(1)}h`;
  return `${Math.round(hours)}h`;
}

export function ticketRef(ref: number): string {
  return `#${ref}`;
}

export function pluralize(count: number, single: string, many?: string): string {
  return `${count} ${count === 1 ? single : (many ?? `${single}s`)}`;
}

export function appointmentWindow(
  scheduledAt: number,
  durationMinutes: number,
): { label: string; isLive: boolean; isSoon: boolean } {
  const diff = scheduledAt - Date.now();
  const endDiff = scheduledAt + durationMinutes * MINUTE - Date.now();

  if (diff <= 5 * MINUTE && endDiff > 0) {
    return { label: "Live now · Join on time", isLive: true, isSoon: true };
  }
  if (diff > 0 && diff <= 30 * MINUTE) {
    return { label: `Starts in ${Math.max(1, Math.round(diff / MINUTE))}m`, isLive: false, isSoon: true };
  }
  if (diff > 0 && diff < DAY) {
    const hrs = Math.round(diff / HOUR);
    return { label: hrs <= 1 ? "In ~1 hour" : `In ${hrs} hours`, isLive: false, isSoon: false };
  }
  if (endDiff <= 0) {
    return { label: "Time passed", isLive: false, isSoon: false };
  }
  return {
    label: new Date(scheduledAt).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }),
    isLive: false,
    isSoon: false,
  };
}

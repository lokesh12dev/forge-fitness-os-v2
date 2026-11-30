const DAY = 86_400_000;

export function startOfDay(d: Date = new Date()) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function dateKey(d: Date = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dateKeyInTimeZone(d: Date = new Date(), timeZone = "Asia/Kolkata"): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d);
  } catch {
    return dateKey(d);
  }
}

export function daysAgo(n: number, hour = 12) {
  const d = startOfDay(new Date(Date.now() - n * DAY));
  d.setHours(hour, 0, 0, 0);
  return d;
}

export function startOfWeek(d: Date = new Date()) {
  const date = startOfDay(d);
  const day = date.getDay();
  const diff = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diff);
  return date;
}

export function relativeTime(input: Date | number) {
  const d = typeof input === "number" ? new Date(input) : input;
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days}d`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function shortDate(input: Date | number) {
  const d = typeof input === "number" ? new Date(input) : input;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function weekdayName(d: Date) {
  return d.toLocaleDateString("en-US", { weekday: "long" });
}

export function addDays(d: Date, n: number) {
  return new Date(d.getTime() + n * DAY);
}


// Calendar keys represent local calendar days. UTC is used here only for
// weekday arithmetic so the server's timezone cannot shift the selection.
export function calendarDay(key: string): Date {
  return new Date(key + "T12:00:00Z");
}

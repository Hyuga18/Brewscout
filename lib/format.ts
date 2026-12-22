import type { OpeningWindow } from "./cafes";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_MIN = 1440;

type Schedule = { is24h: boolean; hours: OpeningWindow[] };

/** Normalize string by stripping diacritics / accents (e.g. "Dasmariñas" -> "dasmarinas"). */
export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function formatPrice(min: number | null, max: number | null): string | null {
  if (min == null && max == null) return null;
  if (min == null || max == null || min === max) return `₱${min ?? max}`;
  return `₱${min}–${max}`;
}

/** "16:30:00" -> "4:30 PM" */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (m === 0 && h === 0) return "midnight";
  if (m === 0 && h === 12) return "noon";
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}

/** "Nov 10, 2026" in Manila. */
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    timeZone: "Asia/Manila",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Day of week (0 = Sunday) and minute of the day in Asia/Manila, which has no daylight saving. */
function manila(now: number) {
  const d = new Date(now + 8 * 3_600_000);
  return { day: d.getUTCDay(), minute: d.getUTCHours() * 60 + d.getUTCMinutes() };
}

export type CafeStatus = { open: boolean; text: string };

/** Whether a café is open at `now`, and the next change worth telling someone about. */
export function cafeStatus({ is24h, hours }: Schedule, now: number): CafeStatus {
  if (is24h) return { open: true, text: "Open 24 hours" };
  const { day, minute } = manila(now);

  for (const h of hours) {
    const opens = minutes(h.opens);
    const closes = minutes(h.closes);
    const pastMidnight = closes <= opens; // equal means the whole day, 00:00 to 24:00
    const today = h.dayOfWeek === day && minute >= opens && (pastMidnight || minute < closes);
    const sinceYesterday = pastMidnight && h.dayOfWeek === (day + 6) % 7 && minute < closes;
    if (!today && !sinceYesterday) continue;
    const left = closes - minute + (today && pastMidnight ? DAY_MIN : 0);
    const at = formatTime(h.closes);
    return { open: true, text: left <= 45 ? `Closes soon, at ${at}` : `Open until ${at}` };
  }

  for (let ahead = 0; ahead <= 7; ahead++) {
    const next = hours
      .filter((h) => h.dayOfWeek === (day + ahead) % 7 && (ahead > 0 || minutes(h.opens) > minute))
      .sort((a, b) => a.opens.localeCompare(b.opens))[0];
    if (!next) continue;
    const when = ahead === 0 ? "" : ahead === 1 ? " tomorrow" : ` ${DAYS[next.dayOfWeek]}`;
    return { open: false, text: `Closed, opens ${formatTime(next.opens)}${when}` };
  }
  return { open: false, text: "Hours not known" };
}

/** Open past 10 PM today. */
export function opensLate({ is24h, hours }: Schedule, now: number): boolean {
  const { day } = manila(now);
  return is24h || hours.some((h) => h.dayOfWeek === day && (h.closes <= h.opens || minutes(h.closes) > 22 * 60));
}

/** Weekly hours with equal days in a row joined: ["Mon–Fri, 8 AM–10 PM", "Saturday, Closed"]. */
export function hoursLines({ is24h, hours }: Schedule): string[] {
  if (is24h) return ["Daily, 24 hours"];
  if (hours.length === 0) return [];
  const groups: { from: number; to: number; text: string }[] = [];
  for (const day of [1, 2, 3, 4, 5, 6, 0]) {
    const text =
      hours
        .filter((h) => h.dayOfWeek === day)
        .map((h) => (h.opens === h.closes ? "24 hours" : `${formatTime(h.opens)}–${formatTime(h.closes)}`))
        .join(", ") || "Closed";
    const last = groups.at(-1);
    if (last?.text === text) last.to = day;
    else groups.push({ from: day, to: day, text });
  }
  if (groups.length === 1) return [`Daily, ${groups[0].text}`];
  return groups.map(({ from, to, text }) =>
    from === to ? `${DAYS[from]}, ${text}` : `${DAYS[from].slice(0, 3)}–${DAYS[to].slice(0, 3)}, ${text}`,
  );
}

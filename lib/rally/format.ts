export const COMING_SOON = "Details coming soon / 详情即将公布";

const WEEKDAYS_ZH: Record<string, string> = {
  Sun: "周日", Mon: "周一", Tue: "周二", Wed: "周三", Thu: "周四", Fri: "周五", Sat: "周六",
};

function parts(iso: string, timeZone: string): Record<string, string> {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
    timeZoneName: "short",
  });
  const out: Record<string, string> = {};
  for (const p of fmt.formatToParts(new Date(iso))) out[p.type] = p.value;
  return out;
}

/** "Sat, Dec 12 · 2:00 PM PST", shown in the rally's own time zone. A written note wins. */
export function formatRallyTime(startsAt: string | null, timezone: string, timeNote: string | null): string {
  if (timeNote) return timeNote;
  if (!startsAt) return COMING_SOON;
  const p = parts(startsAt, timezone);
  return `${p.weekday}, ${p.month} ${p.day} · ${p.hour}:${p.minute} ${p.dayPeriod} ${p.timeZoneName}`;
}

/** The date tile on a rally card: "12 月" / "12" / "周六". */
export function dateBlock(startsAt: string | null, timezone: string): { month: string; day: string; weekday: string } {
  if (!startsAt) return { month: "12 月", day: "12", weekday: "周六" };
  const fmt = new Intl.DateTimeFormat("en-US", { timeZone: timezone, month: "numeric", day: "numeric", weekday: "short" });
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(new Date(startsAt))) p[part.type] = part.value;
  return { month: `${p.month} 月`, day: p.day, weekday: WEEKDAYS_ZH[p.weekday] ?? p.weekday };
}

export function mapsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/** Converts a wall-clock "yyyy-mm-ddThh:mm" in `timezone` to a UTC ISO string. */
export function localToUtcIso(local: string, timezone: string): string {
  const asUtc = Date.parse(`${local}:00Z`);
  // Offset of the zone at that moment; one correction pass handles DST edges well enough.
  const offsetAt = (t: number) => {
    const p: Record<string, string> = {};
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
      hour: "2-digit", minute: "2-digit", second: "2-digit",
    });
    for (const part of fmt.formatToParts(new Date(t))) p[part.type] = part.value;
    const wall = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return wall - t;
  };
  let t = asUtc - offsetAt(asUtc);
  t = asUtc - offsetAt(t);
  return new Date(t).toISOString();
}

/** A UTC ISO time as "yyyy-mm-ddThh:mm" wall-clock time in `timezone` ("" when null). */
export function utcToLocal(iso: string | null, timezone: string): string {
  if (!iso) return "";
  const p: Record<string, string> = {};
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
  for (const part of fmt.formatToParts(new Date(iso))) p[part.type] = part.value;
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** Online events have no state; they are listed apart from in-person rallies. */
export function splitOnline<T extends { state: string }>(rallies: T[]): { online: T[]; inPerson: T[] } {
  return { online: rallies.filter((r) => !r.state), inPerson: rallies.filter((r) => r.state) };
}

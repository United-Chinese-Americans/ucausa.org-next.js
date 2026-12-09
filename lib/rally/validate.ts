import { createHash } from "node:crypto";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const MAX_PHOTOS_PER_BATCH = 9;
export const MAX_CAPTION = 200;
export const POSTER_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type PosterType = (typeof POSTER_TYPES)[number];

export type PhotoBatchInput = {
  count: number;
  city: string;
  state: string;
  rallyId: number | null;
  name: string;
  caption: string;
  consent: true;
};

export type RallySubmissionInput = {
  city: string;
  state: string;
  /** Wall-clock time at the rally, "yyyy-mm-ddThh:mm". */
  startsAtLocal: string;
  timezone: string;
  venueAddress: string;
  organizerContact: string;
  rsvpUrl: string | null;
  hasPoster: boolean;
  posterType?: PosterType;
};

const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });

function str(v: unknown, max: number): string | null {
  if (v === undefined || v === null) return "";
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t.length > max ? null : t;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz.includes("/")) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parseHttpUrl(v: string): string | null {
  try {
    const u = new URL(v);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

export function parsePhotoBatch(body: unknown): Result<PhotoBatchInput> {
  if (!isObject(body)) return fail("Invalid request");
  if (body.honeypot) return fail("Invalid request");
  const count = body.count;
  if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > MAX_PHOTOS_PER_BATCH) {
    return fail(`Please choose 1 to ${MAX_PHOTOS_PER_BATCH} photos`);
  }
  const city = str(body.city, 80);
  if (!city) return fail("Please enter your city");
  const state = str(body.state, 40);
  if (state === null) return fail("Invalid state");
  const name = str(body.name, 60);
  if (name === null) return fail("Name is too long");
  const caption = str(body.caption, MAX_CAPTION);
  if (caption === null) return fail(`Caption must be ${MAX_CAPTION} characters or fewer`);
  if (body.consent !== true) return fail("Please confirm you agree to the photo terms");
  const rallyId = body.rallyId;
  if (rallyId !== undefined && rallyId !== null && (typeof rallyId !== "number" || !Number.isInteger(rallyId))) {
    return fail("Invalid rally");
  }
  return {
    ok: true,
    value: {
      count, city, state, name: name || "Anonymous", caption, consent: true,
      rallyId: typeof rallyId === "number" ? rallyId : null,
    },
  };
}

export function parseRallySubmission(body: unknown): Result<RallySubmissionInput> {
  if (!isObject(body)) return fail("Invalid request");
  if (body.honeypot) return fail("Invalid request");
  const city = str(body.city, 80);
  if (!city) return fail("Please enter the city");
  const state = str(body.state, 40);
  if (!state) return fail("Please enter the state");
  const startsAtLocal = str(body.startsAtLocal, 16);
  if (!startsAtLocal || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsAtLocal)) return fail("Please enter the date and time");
  if (!isValidTimeZone(body.timezone)) return fail("Please choose a time zone");
  const venueAddress = str(body.venueAddress, 300);
  if (!venueAddress) return fail("Please enter the venue address");
  const organizerContact = str(body.organizerContact, 300);
  if (!organizerContact) return fail("Please enter the organizer's contact");
  const rsvpRaw = str(body.rsvpUrl, 500);
  if (rsvpRaw === null) return fail("RSVP link is too long");
  let rsvpUrl: string | null = null;
  if (rsvpRaw) {
    rsvpUrl = parseHttpUrl(rsvpRaw);
    if (!rsvpUrl) return fail("RSVP link must start with https://");
  }
  const hasPoster = body.hasPoster === true;
  let posterType: PosterType | undefined;
  if (hasPoster) {
    if (!POSTER_TYPES.includes(body.posterType as PosterType)) return fail("Poster must be a JPG, PNG or WEBP image");
    posterType = body.posterType as PosterType;
  }
  return {
    ok: true,
    value: { city, state, startsAtLocal, timezone: body.timezone as string, venueAddress, organizerContact, rsvpUrl, hasPoster, posterType },
  };
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.IP_HASH_SALT ?? ""}:${ip}`).digest("hex").slice(0, 32);
}

export type RallyEditFields = {
  id?: number;
  city: string;
  state: string;
  regionLabel: string | null;
  lat: number | null;
  lng: number | null;
  startsAtLocal: string | null;
  timezone: string;
  timeNote: string | null;
  venueName: string | null;
  venueAddress: string | null;
  organizer: string | null;
  contact: string | null;
  rsvpUrl: string | null;
  status: "pending" | "published" | "hidden";
};

const STATUSES = ["pending", "published", "hidden"] as const;

/** Validates the admin rally edit form. Blank optional fields become null. */
export function parseRallyEdit(body: unknown): Result<RallyEditFields> {
  if (!isObject(body)) return fail("Invalid request");
  const opt = (key: string, max: number): string | null | undefined => {
    const v = str(body[key], max);
    return v === null ? undefined : v || null;
  };
  const num = (key: string, min: number, max: number): number | null | undefined => {
    const v = body[key];
    if (v === "" || v === null || v === undefined) return null;
    const n = Number(v);
    return Number.isFinite(n) && n >= min && n <= max ? n : undefined;
  };
  const city = str(body.city, 80);
  if (!city) return fail("City is required");
  const state = str(body.state, 40);
  if (state === null) return fail("State is too long");
  const lat = num("lat", -90, 90);
  const lng = num("lng", -180, 180);
  if (lat === undefined || lng === undefined) return fail("Latitude/longitude must be numbers");
  const startsRaw = str(body.startsAtLocal, 16);
  if (startsRaw === null || (startsRaw && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(startsRaw))) return fail("Invalid date/time");
  if (!isValidTimeZone(body.timezone)) return fail("Choose a time zone");
  if (!STATUSES.includes(body.status as RallyEditFields["status"])) return fail("Invalid status");
  const fields = {
    regionLabel: opt("regionLabel", 60), timeNote: opt("timeNote", 200), venueName: opt("venueName", 200),
    venueAddress: opt("venueAddress", 300), organizer: opt("organizer", 1000), contact: opt("contact", 300),
  };
  for (const [k, v] of Object.entries(fields)) if (v === undefined) return fail(`${k} is too long`);
  const rsvpRaw = opt("rsvpUrl", 500);
  if (rsvpRaw === undefined) return fail("RSVP link is too long");
  const rsvpUrl = rsvpRaw ? parseHttpUrl(rsvpRaw) : null;
  if (rsvpRaw && !rsvpUrl) return fail("RSVP link must start with https://");
  const id = Number.isInteger(body.id) ? (body.id as number) : undefined;
  return {
    ok: true,
    value: {
      id, city, state, lat, lng, startsAtLocal: startsRaw || null, timezone: body.timezone as string,
      status: body.status as RallyEditFields["status"], rsvpUrl,
      ...(fields as { [K in keyof typeof fields]: string | null }),
    },
  };
}

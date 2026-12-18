import { createHash } from "node:crypto";

export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

export const MAX_PHOTOS_PER_BATCH = 9;
export const MAX_CAPTION = 200;
export const MAX_COMMENT = 1000;
export const MAX_COMMENT_NAME = 60;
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

export type CommentInput = { event: string; name: string; body: string };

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

// Cloudflare's published edge ranges (https://www.cloudflare.com/ips/). ucausa.org is proxied
// through Cloudflare to Cloud Run, so the hop Google appends is a Cloudflare address and the
// visitor's address is in CF-Connecting-IP. Requests sent straight to the run.app URL can forge
// that header, so it is only trusted when the last hop really is Cloudflare.
const CF_V4 = [
  "173.245.48.0/20", "103.21.244.0/22", "103.22.200.0/22", "103.31.4.0/22", "141.101.64.0/18",
  "108.162.192.0/18", "190.93.240.0/20", "188.114.96.0/20", "197.234.240.0/22", "198.41.128.0/17",
  "162.158.0.0/15", "104.16.0.0/13", "104.24.0.0/14", "172.64.0.0/13", "131.0.72.0/22",
];
const CF_V6 = ["2400:cb00::/32", "2606:4700::/32", "2803:f800::/32", "2405:b500::/32", "2405:8100::/32", "2a06:98c0::/29", "2c0f:f248::/32"];

function v4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    const v = Number(p);
    if (!/^\d+$/.test(p) || v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

function v6ToBigInt(ip: string): bigint | null {
  if (!ip.includes(":")) return null;
  const [head, tail = ""] = ip.split("::");
  const h = head ? head.split(":") : [];
  const t = tail ? tail.split(":") : [];
  const missing = 8 - h.length - t.length;
  if (missing < 0 || (!ip.includes("::") && missing !== 0)) return null;
  const groups = [...h, ...Array(missing).fill("0"), ...t];
  let n = BigInt(0);
  for (const g of groups) {
    if (!/^[0-9a-f]{1,4}$/i.test(g)) return null;
    n = (n << BigInt(16)) + BigInt(parseInt(g, 16));
  }
  return n;
}

export function isCloudflareIp(ip: string): boolean {
  const v4 = v4ToInt(ip);
  if (v4 !== null) {
    return CF_V4.some((cidr) => {
      const [base, bits] = cidr.split("/");
      const mask = bits === "0" ? 0 : (~0 << (32 - Number(bits))) >>> 0;
      return ((v4 & mask) >>> 0) === ((v4ToInt(base)! & mask) >>> 0);
    });
  }
  const v6 = v6ToBigInt(ip);
  if (v6 === null) return false;
  return CF_V6.some((cidr) => {
    const [base, bits] = cidr.split("/");
    const shift = BigInt(128 - Number(bits));
    return v6 >> shift === v6ToBigInt(base)! >> shift;
  });
}

/**
 * The visitor's IP for rate limiting. Uses the last X-Forwarded-For hop (appended by
 * Google's front end, so the client can't choose it), or CF-Connecting-IP when that last
 * hop is a Cloudflare edge.
 */
export function clientIp(req: Request): string {
  const hops = (req.headers.get("x-forwarded-for") ?? "").split(",").map((h) => h.trim()).filter(Boolean);
  const last = hops[hops.length - 1];
  if (!last) return "unknown";
  const cf = req.headers.get("cf-connecting-ip")?.trim();
  if (cf && isCloudflareIp(last)) return cf;
  return last;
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

/** A visitor comment. `isEvent` says which event keys accept comments. */
export function parseComment(body: unknown, isEvent: (v: unknown) => boolean): Result<CommentInput> {
  if (!isObject(body) || body.honeypot) return fail("Invalid request");
  if (!isEvent(body.event)) return fail("Unknown event");
  const name = str(body.name, MAX_COMMENT_NAME);
  if (name === null) return fail(`Name must be ${MAX_COMMENT_NAME} characters or fewer`);
  const text = str(body.body, MAX_COMMENT);
  if (text === null) return fail(`Comments must be ${MAX_COMMENT} characters or fewer`);
  if (!text) return fail("Please write a comment");
  return { ok: true, value: { event: body.event as string, name: name || "Anonymous", body: text } };
}

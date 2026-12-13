import { randomUUID } from "node:crypto";
import { cached, invalidate } from "./cache";
import { query } from "./db";
import { localToUtcIso } from "./format";
import { geocodeRally } from "./geocode";
import { deletePublic, deleteStaging, publish, signRead, signUpload, stagingExists, type SignedUpload } from "./storage";
import type { Poster, Rally, RallyWithPosters } from "./types";
import type { RallySubmissionInput } from "./validate";

type RallyRow = {
  id: number; slug: string; city: string; state: string; region_label: string | null;
  lat: number | null; lng: number | null; starts_at: Date | null; timezone: string;
  time_note: string | null; venue_name: string | null; venue_address: string | null;
  maps_url: string | null; organizer: string | null; contact: string | null; rsvp_url: string | null;
  status: Rally["status"]; submitted_by_contact: string | null; created_at: Date; updated_at: Date;
};

type PosterRow = { id: number; rally_id: number; url: string | null; staging_path: string | null; sort_order: number };

export function toRally(r: RallyRow): Rally {
  return {
    id: r.id, slug: r.slug, city: r.city, state: r.state, regionLabel: r.region_label,
    lat: r.lat, lng: r.lng, startsAt: r.starts_at ? r.starts_at.toISOString() : null,
    timezone: r.timezone, timeNote: r.time_note, venueName: r.venue_name, venueAddress: r.venue_address,
    mapsUrl: r.maps_url, organizer: r.organizer, contact: r.contact, rsvpUrl: r.rsvp_url,
    status: r.status, submittedByContact: r.submitted_by_contact,
    createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
  };
}

export function toPoster(p: PosterRow): Poster {
  return { id: p.id, rallyId: p.rally_id, url: p.url, stagingPath: p.staging_path, sortOrder: p.sort_order };
}

async function withPosters(rallies: Rally[], publishedOnly: boolean): Promise<RallyWithPosters[]> {
  if (rallies.length === 0) return [];
  const posters = await query<PosterRow>(
    `select id, rally_id, url, staging_path, sort_order from rally_posters
     where rally_id = any($1::int[]) ${publishedOnly ? "and url is not null" : ""}
     order by rally_id, sort_order, id`,
    [rallies.map((r) => r.id)],
  );
  const byRally = new Map<number, Poster[]>();
  for (const p of posters) {
    const list = byRally.get(p.rally_id) ?? [];
    list.push(toPoster(p));
    byRally.set(p.rally_id, list);
  }
  return rallies.map((r) => ({ ...r, posters: byRally.get(r.id) ?? [] }));
}

/** Published rallies, Online last, otherwise by state then city. Cached for a minute. */
export function listPublishedRallies(): Promise<RallyWithPosters[]> {
  return cached("rallies:published", 60_000, async () => {
    const rows = await query<RallyRow>(
      `select * from rallies where status = 'published'
       order by (state = '') , state, city`,
    );
    return withPosters(rows.map(toRally), true);
  });
}

/** Every rally for the admin screen; staged posters get a signed preview link. */
export async function listAllRallies(): Promise<RallyWithPosters[]> {
  const rows = await query<RallyRow>(
    `select * from rallies order by case status when 'pending' then 0 when 'published' then 1 else 2 end, state, city`,
  );
  const rallies = await withPosters(rows.map(toRally), false);
  await Promise.all(
    rallies.flatMap((r) =>
      r.posters.map(async (p) => {
        if (p.url || !p.stagingPath) return;
        p.previewUrl = (await stagingExists(p.stagingPath)) ? await signRead(p.stagingPath) : null;
      }),
    ),
  );
  return rallies;
}

export const MAX_POSTER_BYTES = 10 * 1024 * 1024;
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Saves an organizer's rally submission as pending; returns a poster upload URL if one is attached. */
export async function createSubmission(
  input: RallySubmissionInput,
  ipHash: string,
): Promise<{ rallyId: number; posterUpload?: SignedUpload }> {
  const slug = `sub-${randomUUID().slice(0, 8)}`;
  // Look up the map dot now, so the rally is on the map as soon as an admin publishes it.
  const at = await geocodeRally(input);
  const [row] = await query<{ id: number }>(
    `insert into rallies (slug, city, state, starts_at, timezone, venue_address, contact, rsvp_url,
       status, submitted_by_contact, submitted_ip_hash, lat, lng)
     values ($1,$2,$3,$4,$5,$6,$7,$8,'pending',$7,$9,$10,$11) returning id`,
    [slug, input.city, input.state, localToUtcIso(input.startsAtLocal, input.timezone), input.timezone,
     input.venueAddress, input.organizerContact, input.rsvpUrl, ipHash, at?.lat ?? null, at?.lng ?? null],
  );
  if (!input.hasPoster || !input.posterType) return { rallyId: row.id };
  const stagingPath = `posters/${randomUUID()}.${EXT[input.posterType]}`;
  await query("insert into rally_posters (rally_id, staging_path, sort_order) values ($1, $2, 0)", [row.id, stagingPath]);
  return { rallyId: row.id, posterUpload: await signUpload(stagingPath, input.posterType, MAX_POSTER_BYTES) };
}

export type RallyEditInput = {
  id?: number;
  city: string;
  state: string;
  regionLabel: string | null;
  lat: number | null;
  lng: number | null;
  /** Wall-clock "yyyy-mm-ddThh:mm" in `timezone`, or null when unknown. */
  startsAtLocal: string | null;
  timezone: string;
  timeNote: string | null;
  venueName: string | null;
  venueAddress: string | null;
  organizer: string | null;
  contact: string | null;
  rsvpUrl: string | null;
  status: Rally["status"];
};

/** Creates or updates a rally from the admin form; returns its id. */
export async function upsertRally(input: RallyEditInput): Promise<number> {
  // Blank latitude/longitude: look them up from the venue or city so the rally gets a dot.
  if (input.lat === null || input.lng === null) {
    const at = await geocodeRally(input);
    if (at) input = { ...input, lat: at.lat, lng: at.lng };
  }
  const startsAt = input.startsAtLocal ? localToUtcIso(input.startsAtLocal, input.timezone) : null;
  const values = [
    input.city, input.state, input.regionLabel, input.lat, input.lng, startsAt, input.timezone, input.timeNote,
    input.venueName, input.venueAddress, input.organizer, input.contact, input.rsvpUrl,
  ];
  if (input.id) {
    const rows = await query<{ id: number }>(
      `update rallies set city=$2, state=$3, region_label=$4, lat=$5, lng=$6, starts_at=$7, timezone=$8,
         time_note=$9, venue_name=$10, venue_address=$11, organizer=$12, contact=$13, rsvp_url=$14, updated_at=now()
       where id=$1 returning id`,
      [input.id, ...values],
    );
    if (!rows[0]) throw new Error("Rally not found");
    await setRallyStatus(input.id, input.status);
    return input.id;
  }
  const [row] = await query<{ id: number }>(
    `insert into rallies (slug, city, state, region_label, lat, lng, starts_at, timezone, time_note,
       venue_name, venue_address, organizer, contact, rsvp_url, status)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'pending') returning id`,
    [`r-${randomUUID().slice(0, 8)}`, ...values],
  );
  await setRallyStatus(row.id, input.status);
  return row.id;
}

/** Publishing also publishes any posters still waiting in staging. */
export async function setRallyStatus(id: number, status: Rally["status"]): Promise<void> {
  if (status === "published") {
    const staged = await query<{ id: number; staging_path: string }>(
      "select id, staging_path from rally_posters where rally_id = $1 and url is null and staging_path is not null",
      [id],
    );
    for (const p of staged) {
      // A poster whose upload never finished (or expired from staging) is dropped, not fatal.
      if (await stagingExists(p.staging_path)) await publishPoster(p.id, p.staging_path);
      else await query("delete from rally_posters where id = $1", [p.id]);
    }
  }
  await query("update rallies set status = $2, updated_at = now() where id = $1", [id, status]);
  invalidate("rallies:");
}

async function publishPoster(posterId: number, stagingPath: string): Promise<void> {
  const file = stagingPath.split("/").pop()!;
  const url = await publish(stagingPath, `national-jacky-liang-day-posters/submissions/${file}`);
  await query("update rally_posters set url = $2, staging_path = null where id = $1", [posterId, url]);
  invalidate("rallies:");
}

export async function addPosterByUrl(rallyId: number, url: string): Promise<void> {
  await query(
    `insert into rally_posters (rally_id, url, sort_order)
     values ($1, $2, coalesce((select max(sort_order) + 1 from rally_posters where rally_id = $1), 0))`,
    [rallyId, url],
  );
  invalidate("rallies:");
}

/** An admin poster upload: returns a signed URL; call confirmPosterUpload after the PUT. */
export async function addPosterUpload(rallyId: number, contentType: string): Promise<{ posterId: number } & SignedUpload> {
  const ext = EXT[contentType];
  if (!ext) throw new Error("Poster must be JPG, PNG or WEBP");
  const stagingPath = `posters/${randomUUID()}.${ext}`;
  const [row] = await query<{ id: number }>(
    `insert into rally_posters (rally_id, staging_path, sort_order)
     values ($1, $2, coalesce((select max(sort_order) + 1 from rally_posters where rally_id = $1), 0)) returning id`,
    [rallyId, stagingPath],
  );
  return { posterId: row.id, ...(await signUpload(stagingPath, contentType, MAX_POSTER_BYTES)) };
}

/** Admin-uploaded posters are trusted: publish right away. */
export async function confirmPosterUpload(posterId: number): Promise<void> {
  const [p] = await query<{ staging_path: string | null }>("select staging_path from rally_posters where id = $1", [posterId]);
  if (p?.staging_path) await publishPoster(posterId, p.staging_path);
}

export async function removePoster(posterId: number): Promise<void> {
  const [p] = await query<{ url: string | null; staging_path: string | null }>(
    "delete from rally_posters where id = $1 returning url, staging_path",
    [posterId],
  );
  if (!p) return;
  invalidate("rallies:");
  if (p.staging_path) await deleteStaging(p.staging_path);
  // Only delete files we uploaded; the original posters stay in the bucket.
  const marker = "/national-jacky-liang-day-posters/submissions/";
  if (p.url?.includes(marker)) await deletePublic(`national-jacky-liang-day-posters/submissions/${p.url.split(marker)[1]}`);
}

export async function deleteRally(id: number): Promise<void> {
  const posters = await query<{ id: number }>("select id from rally_posters where rally_id = $1", [id]);
  for (const p of posters) await removePoster(p.id);
  await query("delete from rallies where id = $1", [id]);
  invalidate("rallies:");
}

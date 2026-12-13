import { randomUUID } from "node:crypto";
import { cached, invalidate } from "./cache";
import { query, withTx } from "./db";
import { deletePublic, deleteStaging, publicUrl, publish, signRead, signUpload, stagingInfo, type SignedUpload } from "./storage";
import type { PhotoStatus } from "./types";
import type { PhotoBatchInput } from "./validate";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const PUBLIC_PREFIX = "national-rally-photos";

export type PublicPhoto = {
  id: number; url: string; width: number | null; height: number | null;
  city: string; state: string; name: string; caption: string; createdAt: string;
};

export type AdminPhoto = PublicPhoto & { status: PhotoStatus; previewUrl: string | null; reviewedAt: string | null };

type PhotoRow = {
  id: number; staging_path: string; object_path: string | null; url: string | null;
  width: number | null; height: number | null; city: string; state: string;
  submitter_name: string; caption: string; status: PhotoStatus; uploaded: boolean; created_at: Date; reviewed_at: Date | null;
};

function toPublic(r: PhotoRow): PublicPhoto {
  return {
    id: r.id, url: r.url ?? "", width: r.width, height: r.height, city: r.city, state: r.state,
    name: r.submitter_name, caption: r.caption, createdAt: r.created_at.toISOString(),
  };
}

/** Creates pending photo rows and a signed upload URL for each. */
export async function createBatch(
  input: PhotoBatchInput,
  ipHash: string,
): Promise<{ batchId: string; uploads: ({ photoId: number } & SignedUpload)[] }> {
  const batchId = randomUUID();
  const uploads: ({ photoId: number } & SignedUpload)[] = [];
  for (let i = 0; i < input.count; i++) {
    const stagingPath = `photos/${randomUUID()}.jpg`;
    const [row] = await query<{ id: number }>(
      `insert into photos (upload_batch_id, staging_path, city, state, rally_id, submitter_name, caption, ip_hash, consent_at)
       values ($1, $2, $3, $4, $5, $6, $7, $8, now()) returning id`,
      [batchId, stagingPath, input.city, input.state, input.rallyId, input.name, input.caption, ipHash],
    );
    uploads.push({ photoId: row.id, ...(await signUpload(stagingPath, "image/jpeg", MAX_PHOTO_BYTES)) });
  }
  return { batchId, uploads };
}

/**
 * Marks the batch's photos whose files really arrived in staging (JPEG, ≤ 5 MB) as
 * uploaded, so only those reach the moderation queue. Returns how many were marked.
 */
export async function completeBatch(
  batchId: string,
  photos: { id: number; width: number; height: number }[],
): Promise<number> {
  const rows = await query<{ id: number; staging_path: string }>(
    "select id, staging_path from photos where upload_batch_id = $1 and uploaded = false and id = any($2::int[])",
    [batchId, photos.map((p) => p.id)],
  );
  let marked = 0;
  for (const row of rows) {
    const info = await stagingInfo(row.staging_path);
    if (!info) continue;
    if (info.size > MAX_PHOTO_BYTES || info.contentType !== "image/jpeg") {
      await deleteStaging(row.staging_path);
      continue;
    }
    const dims = photos.find((p) => p.id === row.id)!;
    const width = Number.isInteger(dims.width) && dims.width > 0 ? dims.width : null;
    const height = Number.isInteger(dims.height) && dims.height > 0 ? dims.height : null;
    await query("update photos set uploaded = true, width = $2, height = $3 where id = $1", [row.id, width, height]);
    marked++;
  }
  return marked;
}

/** Approved photos for the public wall, newest first. Cached briefly: every open wall polls. */
export function listApproved(opts: { city?: string; before?: number; limit?: number } = {}): Promise<PublicPhoto[]> {
  const limit = Math.min(Math.max(opts.limit ?? 30, 1), 60);
  const city = opts.city || null;
  const before = opts.before ?? null;
  return cached(`photos:approved:${city}:${before}:${limit}`, 15_000, async () => {
    const rows = await query<PhotoRow>(
      `select * from photos where status = 'approved'
         and ($1::text is null or city = $1) and ($2::int is null or id < $2)
       order by id desc limit $3`,
      [city, before, limit],
    );
    return rows.map(toPublic);
  });
}

/** Approved photos per city, most photos first. */
export function approvedCityCounts(): Promise<{ city: string; count: number }[]> {
  return cached("photos:cities", 60_000, async () => {
    const rows = await query<{ city: string; count: string }>(
      "select city, count(*) as count from photos where status = 'approved' group by city order by count(*) desc, city",
    );
    return rows.map((r) => ({ city: r.city, count: Number(r.count) }));
  });
}

export async function listApprovedCities(): Promise<string[]> {
  return (await approvedCityCounts()).map((r) => r.city);
}

/** Photo counts keyed by city name, for the photo wall map. */
export async function approvedCountsByCity(): Promise<Record<string, number>> {
  return Object.fromEntries((await approvedCityCounts()).map((r) => [r.city, r.count]));
}

export async function pendingCount(): Promise<number> {
  const [row] = await query<{ n: number }>(
    "select count(*)::int as n from photos where status = 'pending' and uploaded = true",
  );
  return row.n;
}

export async function listForAdmin(status: PhotoStatus, limit: number, offset: number): Promise<AdminPhoto[]> {
  const rows = await query<PhotoRow>(
    `select * from photos where status = $1 and uploaded = true
     order by ${status === "pending" ? "id asc" : "coalesce(reviewed_at, created_at) desc"}
     limit $2 offset $3`,
    [status, Math.min(limit, 200), offset],
  );
  return Promise.all(
    rows.map(async (r) => ({
      ...toPublic(r),
      status: r.status,
      reviewedAt: r.reviewed_at ? r.reviewed_at.toISOString() : null,
      // Signed once and reused for 10 minutes (links last 15), so refreshes hit the browser cache.
      previewUrl:
        r.status === "approved"
          ? r.url
          : r.status === "pending"
            ? await cached(`preview:${r.staging_path}`, 10 * 60_000, () => signRead(r.staging_path))
            : null,
    })),
  );
}

function publicPathFor(row: { staging_path: string; created_at: Date }): string {
  const day = row.created_at.toISOString().slice(0, 10);
  const file = row.staging_path.split("/").pop()!;
  return `${PUBLIC_PREFIX}/${day}/${file}`;
}

/**
 * Approves photos: copies each into the public bucket and marks it approved.
 * Already-approved photos count as success, so two admins clicking at once is harmless.
 */
export async function approvePhotos(ids: number[], adminId: number): Promise<number> {
  let done = 0;
  for (const id of ids) {
    const ok = await withTx(async (client) => {
      const { rows } = await client.query<PhotoRow>("select * from photos where id = $1 for update", [id]);
      const row = rows[0];
      if (!row || !row.uploaded) return false;
      if (row.status === "approved") return true;
      if (row.status === "rejected") return false;
      const objectPath = publicPathFor(row);
      const url = await publish(row.staging_path, objectPath);
      await client.query(
        "update photos set status = 'approved', object_path = $2, url = $3, reviewed_at = now(), reviewed_by = $4 where id = $1",
        [id, objectPath, url, adminId],
      );
      return true;
    });
    if (ok) done++;
  }
  invalidate("photos:");
  return done;
}

/** Rejects pending photos and deletes their staged files. */
export async function rejectPhotos(ids: number[], adminId: number): Promise<number> {
  const rows = await query<{ id: number; staging_path: string }>(
    `update photos set status = 'rejected', reviewed_at = now(), reviewed_by = $2
     where id = any($1::int[]) and status = 'pending' returning id, staging_path`,
    [ids, adminId],
  );
  await Promise.all(rows.map((r) => deleteStaging(r.staging_path)));
  return rows.length;
}

/** Takes approved photos down: deletes the public file and marks them rejected. */
export async function unapprovePhotos(ids: number[], adminId: number): Promise<number> {
  const rows = await query<{ id: number; object_path: string | null }>(
    `update photos set status = 'rejected', url = null, reviewed_at = now(), reviewed_by = $2
     where id = any($1::int[]) and status = 'approved' returning id, object_path`,
    [ids, adminId],
  );
  await Promise.all(rows.filter((r) => r.object_path).map((r) => deletePublic(r.object_path!)));
  invalidate("photos:");
  return rows.length;
}

export { publicUrl };

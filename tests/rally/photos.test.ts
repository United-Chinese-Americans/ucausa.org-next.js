import { afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { query } from "@/lib/rally/db";
import {
  approvePhotos, completeBatch, createBatch, listApproved, listForAdmin, rejectPhotos, unapprovePhotos,
} from "@/lib/rally/photos";
import { stagingExists } from "@/lib/rally/storage";
import type { PhotoBatchInput } from "@/lib/rally/validate";

const live = !!process.env.INSTANCE_CONNECTION_NAME && !!process.env.STAGING_BUCKET && !process.env.SKIP_GCS;

const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64",
);

const city = `TestCity-${randomUUID().slice(0, 8)}`;
const input: PhotoBatchInput = { count: 2, city, state: "MA", rallyId: null, name: "Tester", caption: "hi", consent: true };

async function put(upload: { url: string; headers: Record<string, string> }) {
  const res = await fetch(upload.url, { method: "PUT", headers: upload.headers, body: JPEG });
  expect(res.status).toBe(200);
}

describe.skipIf(!live)("photos", () => {
  let adminId: number;

  afterAll(async () => {
    const approved = await query<{ id: number }>("select id from photos where city = $1 and status = 'approved'", [city]);
    if (approved.length) await unapprovePhotos(approved.map((p) => p.id), adminId);
    await query("delete from photos where city = $1", [city]);
    await query("delete from admins where email like 'test-%@example.com'");
  });

  it("creates pending rows with consent and one signed upload URL per photo", async () => {
    adminId = (await query<{ id: number }>(
      "insert into admins (email, password_hash) values ($1, 'x') returning id", [`test-${randomUUID()}@example.com`],
    ))[0].id;
    const batch = await createBatch(input, "iphash");
    expect(batch.uploads).toHaveLength(2);
    const rows = await query<{ status: string; uploaded: boolean; consent_at: Date | null }>(
      "select status, uploaded, consent_at from photos where upload_batch_id = $1", [batch.batchId],
    );
    expect(rows).toHaveLength(2);
    for (const r of rows) {
      expect(r.status).toBe("pending");
      expect(r.uploaded).toBe(false);
      expect(r.consent_at).not.toBeNull();
    }
  });

  it("marks only the photos whose file actually arrived as uploaded", async () => {
    const batch = await createBatch(input, "iphash");
    await put(batch.uploads[0]); // the second upload never happens (signal lost)
    const marked = await completeBatch(batch.batchId, batch.uploads.map((u) => ({ id: u.photoId, width: 1, height: 1 })));
    expect(marked).toBe(1);
    const pending = await listForAdmin("pending", 200, 0);
    // Refreshing the moderation grid reuses the same preview link, so phones can cache images.
    const again = await listForAdmin("pending", 200, 0);
    const first = pending.find((p) => p.id === batch.uploads[0].photoId)!;
    expect(again.find((p) => p.id === first.id)!.previewUrl).toBe(first.previewUrl);
    const ids = pending.map((p) => p.id);
    expect(ids).toContain(batch.uploads[0].photoId);
    expect(ids).not.toContain(batch.uploads[1].photoId);
  });

  it("keeps pending photos off the public wall, publishes approved ones, and approval is idempotent", async () => {
    const batch = await createBatch({ ...input, count: 1 }, "iphash");
    await put(batch.uploads[0]);
    await completeBatch(batch.batchId, [{ id: batch.uploads[0].photoId, width: 1, height: 1 }]);
    const id = batch.uploads[0].photoId;

    expect((await listApproved({ city })).map((p) => p.id)).not.toContain(id);

    expect(await approvePhotos([id], adminId)).toBe(1);
    expect(await approvePhotos([id], adminId)).toBe(1); // second coordinator clicks too
    const wall = await listApproved({ city });
    const photo = wall.find((p) => p.id === id)!;
    expect(photo.url).toMatch(/^https:\/\/storage\.googleapis\.com\/objects\.ucausa\.org\/national-rally-photos\/\d{4}-\d{2}-\d{2}\/[0-9a-f-]+\.jpg$/);
    expect((await fetch(photo.url)).status).toBe(200);

    const [row] = await query<{ reviewed_by: number }>("select reviewed_by from photos where id = $1", [id]);
    expect(row.reviewed_by).toBe(adminId);

    await unapprovePhotos([id], adminId);
    expect((await listApproved({ city })).map((p) => p.id)).not.toContain(id);
  });

  it("rejecting deletes the staged file", async () => {
    const batch = await createBatch({ ...input, count: 1 }, "iphash");
    await put(batch.uploads[0]);
    await completeBatch(batch.batchId, [{ id: batch.uploads[0].photoId, width: 1, height: 1 }]);
    const [row] = await query<{ staging_path: string }>("select staging_path from photos where id = $1", [batch.uploads[0].photoId]);
    expect(await rejectPhotos([batch.uploads[0].photoId], adminId)).toBe(1);
    expect(await stagingExists(row.staging_path)).toBe(false);
  });
});

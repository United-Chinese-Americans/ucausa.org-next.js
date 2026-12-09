import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { deletePublic, deleteStaging, publicUrl, publish, signRead, signUpload, stagingExists } from "@/lib/rally/storage";

const hasGcs = !!process.env.STAGING_BUCKET && !process.env.SKIP_GCS;

// Smallest valid JPEG (1x1).
const JPEG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64",
);

describe.skipIf(!hasGcs)("storage (real buckets)", () => {
  it("uploads with a signed URL, publishes to the public bucket, and deletes", async () => {
    const id = randomUUID();
    const staging = `photos/_test-${id}.jpg`;
    const { url, headers } = await signUpload(staging, "image/jpeg", 5 * 1024 * 1024);
    const put = await fetch(url, { method: "PUT", headers, body: JPEG });
    expect(put.status).toBe(200);
    expect(await stagingExists(staging)).toBe(true);

    // Staging objects are not publicly readable, only through a signed GET.
    const direct = await fetch(`https://storage.googleapis.com/${process.env.STAGING_BUCKET}/${staging}`);
    expect([401, 403]).toContain(direct.status);
    expect((await fetch(await signRead(staging))).status).toBe(200);

    const publicPath = `national-rally-photos/_test/${id}.jpg`;
    const published = await publish(staging, publicPath);
    expect(published).toBe(publicUrl(publicPath));
    const res = await fetch(published);
    expect(res.status).toBe(200);
    // Short cache lifetime so takedowns take effect within minutes, not a year.
    expect(res.headers.get("cache-control")).toContain("max-age=300");
    expect(await stagingExists(staging)).toBe(false);
    // Publishing again is a no-op that still returns the public URL.
    expect(await publish(staging, publicPath)).toBe(published);

    await deletePublic(publicPath);
    expect((await fetch(`${published}?nocache=${id}`)).status).toBe(404);
  });

  it("refuses an upload with a different content type than signed", async () => {
    const { url, headers } = await signUpload(`photos/_test-${randomUUID()}.jpg`, "image/jpeg", 1024);
    const put = await fetch(url, { method: "PUT", headers: { ...headers, "Content-Type": "text/html" }, body: "<script>" });
    expect(put.status).toBe(403);
  });

  it("is single-use: a second PUT to the same link can't replace the file", async () => {
    const path = `photos/_test-${randomUUID()}.jpg`;
    const { url, headers } = await signUpload(path, "image/jpeg", 5 * 1024 * 1024);
    expect((await fetch(url, { method: "PUT", headers, body: JPEG })).status).toBe(200);
    expect((await fetch(url, { method: "PUT", headers, body: Buffer.alloc(2000) })).status).toBe(412);
    await deleteStaging(path);
  });

  it("refuses a file larger than the signed size limit", async () => {
    const path = `photos/_test-${randomUUID()}.jpg`;
    const { url, headers } = await signUpload(path, "image/jpeg", 1000);
    const put = await fetch(url, { method: "PUT", headers, body: Buffer.alloc(5000) });
    expect(put.status).toBeGreaterThanOrEqual(400);
    expect(await stagingExists(path)).toBe(false);
  });
});

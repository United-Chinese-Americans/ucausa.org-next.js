import { Storage } from "@google-cloud/storage";
import { PUBLIC_BUCKET, publicUrl } from "./public-url";

// Uploads land in a private staging bucket through short-lived signed URLs, so the
// public bucket is never writable by browsers and nothing unapproved is ever public.
// Approving copies the object into the public bucket.

export { PUBLIC_BUCKET, publicUrl };

export const STAGING_BUCKET = process.env.STAGING_BUCKET || "ucausa-rally-staging";
const SIGNED_URL_TTL_MS = 15 * 60 * 1000;

let storage: Storage | null = null;
function gcs(): Storage {
  storage ??= new Storage();
  return storage;
}

const staging = (path: string) => gcs().bucket(STAGING_BUCKET).file(path);
const published = (path: string) => gcs().bucket(PUBLIC_BUCKET).file(path);

export type SignedUpload = { url: string; headers: Record<string, string> };

/**
 * Signed URL a browser can PUT one file to. The browser must send exactly `headers`.
 * The link is single-use (it can only create the object, never replace it, so nobody
 * can swap a file after an admin has looked at it) and refuses bodies over `maxBytes`.
 */
export async function signUpload(path: string, contentType: string, maxBytes: number): Promise<SignedUpload> {
  const extensionHeaders = {
    "x-goog-if-generation-match": "0",
    "x-goog-content-length-range": `0,${maxBytes}`,
  };
  const [url] = await staging(path).getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + SIGNED_URL_TTL_MS,
    contentType,
    extensionHeaders,
  });
  return { url, headers: { "Content-Type": contentType, ...extensionHeaders } };
}

/** Signed URL for an admin to view a staged (unapproved) file. */
export async function signRead(path: string): Promise<string> {
  const [url] = await staging(path).getSignedUrl({
    version: "v4",
    action: "read",
    expires: Date.now() + SIGNED_URL_TTL_MS,
  });
  return url;
}

export async function stagingExists(path: string): Promise<boolean> {
  const [exists] = await staging(path).exists();
  return exists;
}

/** Size in bytes and content type of a staged file, or null if it is missing. */
export async function stagingInfo(path: string): Promise<{ size: number; contentType: string } | null> {
  try {
    const [meta] = await staging(path).getMetadata();
    return { size: Number(meta.size ?? 0), contentType: String(meta.contentType ?? "") };
  } catch (err) {
    if ((err as { code?: number }).code === 404) return null;
    throw err;
  }
}

/**
 * Copies a staged file into the public bucket and deletes the staged copy.
 * Idempotent: if the staged copy is already gone but the public one exists,
 * it just returns the public URL.
 */
export async function publish(stagingPath: string, publicPath: string): Promise<string> {
  if (await stagingExists(stagingPath)) {
    // Short cache lifetime so a taken-down photo stops being served within minutes.
    await staging(stagingPath).copy(published(publicPath), { cacheControl: "public, max-age=300" });
    await staging(stagingPath).delete({ ignoreNotFound: true });
  } else {
    const [exists] = await published(publicPath).exists();
    if (!exists) throw new Error(`Nothing to publish at ${stagingPath}`);
  }
  return publicUrl(publicPath);
}

export async function deleteStaging(path: string): Promise<void> {
  await staging(path).delete({ ignoreNotFound: true });
}

export async function deletePublic(path: string): Promise<void> {
  await published(path).delete({ ignoreNotFound: true });
}

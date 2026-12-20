/** Only posters in our public bucket can be downloaded through /api/poster. */
const ALLOWED_PREFIX = "https://storage.googleapis.com/objects.ucausa.org/national-jacky-liang-day-posters/";

/** Returns the poster URL if it is one of ours, otherwise null. */
export function checkPosterUrl(raw: string | null): string | null {
  if (!raw) return null;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return null;
  }
  const href = url.origin + url.pathname;
  if (!href.startsWith(ALLOWED_PREFIX) || url.pathname.includes("..") || url.search || url.hash) return null;
  return href;
}

/** Same-origin link that makes the browser save the poster as a file (works in Safari, iOS and every other browser). */
export function posterDownloadHref(url: string): string {
  return `/api/poster?url=${encodeURIComponent(url)}`;
}

/** Content-Disposition header that keeps non-ASCII file names intact. */
export function attachmentHeader(url: string): string {
  const name = decodeURIComponent(url.split("/").pop() || "poster.png");
  const ascii = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

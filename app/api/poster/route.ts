import { attachmentHeader, checkPosterUrl } from "@/lib/rally/poster-download";

/**
 * Sends a rally poster back as a file download. The bucket has no CORS, so the browser
 * can't fetch posters itself; a plain link to this route downloads in every browser.
 */
export async function GET(req: Request) {
  const url = checkPosterUrl(new URL(req.url).searchParams.get("url"));
  if (!url) return new Response("Unknown poster", { status: 400 });
  const upstream = await fetch(url);
  if (!upstream.ok || !upstream.body) return new Response("Poster not found", { status: 404 });
  return new Response(upstream.body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/octet-stream",
      ...(upstream.headers.get("content-length") ? { "Content-Length": upstream.headers.get("content-length")! } : {}),
      "Content-Disposition": attachmentHeader(url),
      "Cache-Control": "public, max-age=3600",
    },
  });
}

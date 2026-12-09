import { completeBatch } from "@/lib/rally/photos";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Finishes an upload: queues the photos whose files arrived for moderation. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const batchId = body?.batchId;
  const photos = Array.isArray(body?.photos) ? body.photos.slice(0, 9) : null;
  if (typeof batchId !== "string" || !UUID.test(batchId) || !photos) {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const clean = photos
    .filter((p: unknown): p is { id: number; width: number; height: number } =>
      typeof p === "object" && p !== null && Number.isInteger((p as { id: unknown }).id))
    .map((p: { id: number; width: unknown; height: unknown }) => ({
      id: p.id, width: Number(p.width) || 0, height: Number(p.height) || 0,
    }));
  const received = await completeBatch(batchId, clean);
  return Response.json({ ok: true, received });
}

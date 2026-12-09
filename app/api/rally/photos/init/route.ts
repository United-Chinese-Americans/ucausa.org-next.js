import { createBatch } from "@/lib/rally/photos";
import { LIMITS, hit } from "@/lib/rally/ratelimit";
import { clientIp, hashIp, parsePhotoBatch } from "@/lib/rally/validate";

export const dynamic = "force-dynamic";

/** Starts a photo upload: validates the form and returns one signed upload URL per photo. */
export async function POST(req: Request) {
  const parsed = parsePhotoBatch(await req.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  const ipHash = hashIp(clientIp(req));
  const { photoBatch, photosPerDay } = LIMITS;
  if (
    !(await hit(`batch:${ipHash}`, photoBatch.limit, photoBatch.windowSec)) ||
    !(await hit(`photos:${ipHash}`, photosPerDay.limit, photosPerDay.windowSec, parsed.value.count))
  ) {
    return Response.json(
      { error: "Too many uploads from this connection. Please try again later. / 上传次数过多，请稍后再试。" },
      { status: 429 },
    );
  }
  return Response.json(await createBatch(parsed.value, ipHash));
}

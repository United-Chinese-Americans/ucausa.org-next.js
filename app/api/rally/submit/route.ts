import { LIMITS, hit } from "@/lib/rally/ratelimit";
import { createSubmission } from "@/lib/rally/rallies";
import { clientIp, hashIp, parseRallySubmission } from "@/lib/rally/validate";

export const dynamic = "force-dynamic";

/** Organizer submission of a new city rally. Saved as pending until an admin publishes it. */
export async function POST(req: Request) {
  const parsed = parseRallySubmission(await req.json().catch(() => null));
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const ipHash = hashIp(clientIp(req));
  if (!(await hit(`submit:${ipHash}`, LIMITS.submission.limit, LIMITS.submission.windowSec))) {
    return Response.json({ error: "Too many submissions. Please email info@ucausa.org instead." }, { status: 429 });
  }
  const { posterUploadUrl } = await createSubmission(parsed.value, ipHash);
  return Response.json({ ok: true, posterUploadUrl });
}

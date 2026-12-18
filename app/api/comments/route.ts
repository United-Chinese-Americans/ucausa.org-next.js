import { createComment, isCommentEvent, listApprovedComments } from "@/lib/rally/comments";
import { LIMITS, hit } from "@/lib/rally/ratelimit";
import { clientIp, hashIp, parseComment } from "@/lib/rally/validate";

export const dynamic = "force-dynamic";

/** Approved comments for an event: GET /api/comments?event=jacky-liang-funeral */
export async function GET(req: Request) {
  const event = new URL(req.url).searchParams.get("event");
  if (!isCommentEvent(event)) return Response.json({ error: "Unknown event" }, { status: 400 });
  return Response.json({ comments: await listApprovedComments(event) });
}

/** A visitor comment. Saved as pending until an admin approves it. */
export async function POST(req: Request) {
  const parsed = parseComment(await req.json().catch(() => null), isCommentEvent);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  const ipHash = hashIp(clientIp(req));
  if (!(await hit(`comment:${ipHash}`, LIMITS.comment.limit, LIMITS.comment.windowSec))) {
    return Response.json({ error: "Too many comments. Please try again later." }, { status: 429 });
  }
  await createComment(parsed.value, ipHash);
  return Response.json({ ok: true });
}

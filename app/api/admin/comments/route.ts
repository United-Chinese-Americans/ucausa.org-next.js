import { adminRoute } from "@/lib/rally/auth";
import {
  approveComments, listCommentsForAdmin, pendingCommentCount, rejectComments, unapproveComments,
  type CommentStatus,
} from "@/lib/rally/comments";

export const dynamic = "force-dynamic";

const STATUSES: CommentStatus[] = ["pending", "approved", "rejected"];
const PAGE = 50;

export const GET = adminRoute(async (_admin, req: Request) => {
  const params = new URL(req.url).searchParams;
  const status = STATUSES.includes(params.get("status") as CommentStatus) ? (params.get("status") as CommentStatus) : "pending";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [comments, pending] = await Promise.all([listCommentsForAdmin(status, PAGE, page * PAGE), pendingCommentCount()]);
  return Response.json({ comments, pendingCount: pending, pageSize: PAGE });
});

export const POST = adminRoute(async (admin, req: Request) => {
  const body = await req.json().catch(() => null);
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100 || !ids.every(Number.isInteger)) {
    return Response.json({ error: "Choose 1 to 100 comments" }, { status: 400 });
  }
  const list = ids as number[];
  switch (body?.action) {
    case "approve":
      return Response.json({ updated: await approveComments(list, admin.id) });
    case "reject":
      return Response.json({ updated: await rejectComments(list, admin.id) });
    case "unapprove":
      return Response.json({ updated: await unapproveComments(list, admin.id) });
    default:
      return Response.json({ error: "Unknown action" }, { status: 400 });
  }
});

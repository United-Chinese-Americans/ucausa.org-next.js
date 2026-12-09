import { adminRoute } from "@/lib/rally/auth";
import { approvePhotos, listForAdmin, pendingCount, rejectPhotos, unapprovePhotos } from "@/lib/rally/photos";
import type { PhotoStatus } from "@/lib/rally/types";

export const dynamic = "force-dynamic";

const STATUSES: PhotoStatus[] = ["pending", "approved", "rejected"];
const PAGE = 60;

export const GET = adminRoute(async (_admin, req: Request) => {
  const params = new URL(req.url).searchParams;
  const status = STATUSES.includes(params.get("status") as PhotoStatus) ? (params.get("status") as PhotoStatus) : "pending";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [photos, pending] = await Promise.all([listForAdmin(status, PAGE, page * PAGE), pendingCount()]);
  return Response.json({ photos, pendingCount: pending, pageSize: PAGE });
});

export const POST = adminRoute(async (admin, req: Request) => {
  const body = await req.json().catch(() => null);
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 100 || !ids.every(Number.isInteger)) {
    return Response.json({ error: "Choose 1 to 100 photos" }, { status: 400 });
  }
  const list = ids as number[];
  switch (body?.action) {
    case "approve":
      return Response.json({ updated: await approvePhotos(list, admin.id) });
    case "reject":
      return Response.json({ updated: await rejectPhotos(list, admin.id) });
    case "unapprove":
      return Response.json({ updated: await unapprovePhotos(list, admin.id) });
    default:
      return Response.json({ error: "Unknown action" }, { status: 400 });
  }
});

import { adminRoute } from "@/lib/rally/auth";
import {
  addPosterByUrl, addPosterUpload, confirmPosterUpload, deleteRally, listAllRallies, removePoster, setRallyStatus, upsertRally,
} from "@/lib/rally/rallies";
import { parseHttpUrl, parseRallyEdit } from "@/lib/rally/validate";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "published", "hidden"];
const bad = (error: string) => Response.json({ error }, { status: 400 });

export const GET = adminRoute(async () => Response.json({ rallies: await listAllRallies() }));

/** One endpoint, several actions: save, status, delete, posterUrl, posterUpload, posterConfirm, posterRemove. */
export const POST = adminRoute(async (_admin, req: Request) => {
  const body = await req.json().catch(() => null);
  const id = (k: string) => (Number.isInteger(body?.[k]) ? (body[k] as number) : null);
  try {
    switch (body?.action) {
      case "save": {
        const parsed = parseRallyEdit(body.rally);
        if (!parsed.ok) return bad(parsed.error);
        return Response.json({ id: await upsertRally(parsed.value) });
      }
      case "status": {
        const rallyId = id("id");
        if (!rallyId || !STATUSES.includes(body.status)) return bad("Invalid request");
        await setRallyStatus(rallyId, body.status);
        return Response.json({ ok: true });
      }
      case "delete": {
        const rallyId = id("id");
        if (!rallyId) return bad("Invalid request");
        await deleteRally(rallyId);
        return Response.json({ ok: true });
      }
      case "posterUrl": {
        const rallyId = id("rallyId");
        const url = typeof body.url === "string" ? parseHttpUrl(body.url.trim()) : null;
        if (!rallyId || !url) return bad("Enter a full https:// poster link");
        await addPosterByUrl(rallyId, url);
        return Response.json({ ok: true });
      }
      case "posterUpload": {
        const rallyId = id("rallyId");
        if (!rallyId || typeof body.contentType !== "string") return bad("Invalid request");
        return Response.json(await addPosterUpload(rallyId, body.contentType));
      }
      case "posterConfirm": {
        const posterId = id("posterId");
        if (!posterId) return bad("Invalid request");
        await confirmPosterUpload(posterId);
        return Response.json({ ok: true });
      }
      case "posterRemove": {
        const posterId = id("posterId");
        if (!posterId) return bad("Invalid request");
        await removePoster(posterId);
        return Response.json({ ok: true });
      }
      default:
        return bad("Unknown action");
    }
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Something went wrong");
  }
});

import { adminRoute } from "@/lib/rally/auth";
import { addAdmin, changePassword, listAdmins, removeAdmin } from "@/lib/rally/admins";

export const dynamic = "force-dynamic";

const bad = (error: string) => Response.json({ error }, { status: 400 });

export const GET = adminRoute(async (admin) => Response.json({ admins: await listAdmins(), me: admin.id }));

/** Add an admin; the temporary password is returned once. */
export const POST = adminRoute(async (_admin, req: Request) => {
  const body = await req.json().catch(() => null);
  if (typeof body?.email !== "string") return bad("Enter an email");
  try {
    return Response.json(await addAdmin(body.email, typeof body.name === "string" ? body.name : ""));
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Could not add admin");
  }
});

export const DELETE = adminRoute(async (admin, req: Request) => {
  const id = Number(new URL(req.url).searchParams.get("id"));
  if (!Number.isInteger(id)) return bad("Invalid request");
  try {
    await removeAdmin(id, admin.id);
    return Response.json({ ok: true });
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Could not remove admin");
  }
});

/** Change your own password. */
export const PATCH = adminRoute(async (admin, req: Request) => {
  const body = await req.json().catch(() => null);
  if (typeof body?.current !== "string" || typeof body?.next !== "string") return bad("Invalid request");
  try {
    await changePassword(admin.id, body.current, body.next);
    return Response.json({ ok: true });
  } catch (err) {
    return bad(err instanceof Error ? err.message : "Could not change password");
  }
});

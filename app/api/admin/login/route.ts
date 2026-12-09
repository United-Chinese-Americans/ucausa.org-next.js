import { cookies } from "next/headers";
import { query } from "@/lib/rally/db";
import { SESSION_COOKIE, SESSION_TTL_MS, signSession, verifyPassword } from "@/lib/rally/auth";
import { LIMITS, hit } from "@/lib/rally/ratelimit";
import { clientIp, hashIp } from "@/lib/rally/validate";

export const dynamic = "force-dynamic";

// A fixed hash so unknown emails take as long as wrong passwords.
const DUMMY_HASH = "$2b$10$o6bpr8knSJtklEEs0VJW9ugnE0Cm1eldnrE8GfJy9wV0sfOu6IDk6";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email || !password) return Response.json({ error: "Enter your email and password" }, { status: 400 });

  const allowed =
    (await hit(`login:${hashIp(clientIp(req))}:${email}`, LIMITS.login.limit, LIMITS.login.windowSec)) &&
    (await hit(`login-email:${email}`, LIMITS.loginPerEmail.limit, LIMITS.loginPerEmail.windowSec));
  if (!allowed) return Response.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });

  const rows = await query<{ id: number; password_hash: string }>(
    "select id, password_hash from admins where email = $1",
    [email],
  );
  const ok = await verifyPassword(password, rows[0]?.password_hash ?? DUMMY_HASH);
  if (!rows[0] || !ok) return Response.json({ error: "Wrong email or password" }, { status: 401 });

  await query("update admins set last_login_at = now() where id = $1", [rows[0].id]);
  (await cookies()).set(SESSION_COOKIE, signSession(rows[0].id), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(SESSION_COOKIE);
  return Response.json({ ok: true });
}

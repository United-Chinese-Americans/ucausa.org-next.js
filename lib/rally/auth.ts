import { createHmac, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { query } from "./db";
import type { Admin } from "./types";

// Admin sessions: an HMAC-signed cookie holding the admin id and an expiry.
// Token = base64url(JSON {a: adminId, exp}) + "." + base64url(HMAC-SHA256(payload)).

export const SESSION_COOKIE = "uca_admin";
export const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;

export class UnauthorizedError extends Error {
  constructor() {
    super("Not logged in");
  }
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short");
  return s;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signSession(adminId: number, now: number = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ a: adminId, exp: now + SESSION_TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySession(token: string | undefined, now: number = Date.now()): { adminId: number } | null {
  if (!token) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!Number.isInteger(data.a) || typeof data.exp !== "number" || data.exp < now) return null;
    return { adminId: data.a };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

type AdminRow = { id: number; email: string; name: string; created_at: Date; last_login_at: Date | null };

export function toAdmin(r: AdminRow): Admin {
  return {
    id: r.id, email: r.email, name: r.name, createdAt: r.created_at.toISOString(),
    lastLoginAt: r.last_login_at ? r.last_login_at.toISOString() : null,
  };
}

/** The logged-in admin, or null. Checks that the account still exists. */
export async function currentAdmin(): Promise<Admin | null> {
  const session = verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const rows = await query<AdminRow>(
    "select id, email, name, created_at, last_login_at from admins where id = $1",
    [session.adminId],
  );
  return rows[0] ? toAdmin(rows[0]) : null;
}

export async function requireAdmin(): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) throw new UnauthorizedError();
  return admin;
}

/** Wraps an admin route handler: answers 401 JSON when not logged in. */
export function adminRoute<A extends unknown[]>(
  handler: (admin: Admin, ...args: A) => Promise<Response>,
): (...args: A) => Promise<Response> {
  return async (...args: A) => {
    let admin: Admin;
    try {
      admin = await requireAdmin();
    } catch (err) {
      if (err instanceof UnauthorizedError) return Response.json({ error: "Not logged in" }, { status: 401 });
      throw err;
    }
    return handler(admin, ...args);
  };
}

export function randomPassword(length = 12): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

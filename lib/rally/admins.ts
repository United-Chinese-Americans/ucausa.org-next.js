import { query } from "./db";
import { hashPassword, randomPassword, toAdmin, verifyPassword } from "./auth";
import type { Admin } from "./types";

export const MIN_PASSWORD = 10;

export async function listAdmins(): Promise<Admin[]> {
  const rows = await query<Parameters<typeof toAdmin>[0]>(
    "select id, email, name, created_at, last_login_at from admins order by email",
  );
  return rows.map(toAdmin);
}

/** Adds an admin with a random temporary password (shown once). */
export async function addAdmin(email: string, name: string): Promise<{ id: number; tempPassword: string }> {
  const clean = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error("Enter a valid email");
  const tempPassword = randomPassword();
  const rows = await query<{ id: number }>(
    "insert into admins (email, password_hash, name) values ($1, $2, $3) on conflict (email) do nothing returning id",
    [clean, await hashPassword(tempPassword), name.trim()],
  );
  if (!rows[0]) throw new Error("That email is already an admin");
  return { id: rows[0].id, tempPassword };
}

export async function removeAdmin(id: number, actingAdminId: number): Promise<void> {
  if (id === actingAdminId) throw new Error("You can't remove yourself");
  await query("delete from admins where id = $1", [id]);
}

export async function changePassword(adminId: number, current: string, next: string): Promise<void> {
  if (next.length < MIN_PASSWORD) throw new Error(`New password must be at least ${MIN_PASSWORD} characters`);
  const [row] = await query<{ password_hash: string }>("select password_hash from admins where id = $1", [adminId]);
  if (!row || !(await verifyPassword(current, row.password_hash))) throw new Error("Current password is wrong");
  await query("update admins set password_hash = $2 where id = $1", [adminId, await hashPassword(next)]);
}

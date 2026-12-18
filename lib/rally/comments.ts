import { cached, invalidate } from "./cache";
import { query } from "./db";
import type { CommentInput } from "./validate";
import type { AdminComment, CommentEvent, CommentStatus, PublicComment } from "./comment-events";

export * from "./comment-events";

type CommentRow = {
  id: number; event: string; author_name: string; body: string; status: CommentStatus;
  created_at: Date; reviewed_at: Date | null;
};

function toPublic(r: CommentRow): PublicComment {
  return { id: r.id, name: r.author_name, body: r.body, createdAt: r.created_at.toISOString() };
}

/** Saves a comment as pending; it shows on the page only after an admin approves it. */
export async function createComment(input: CommentInput, ipHash: string): Promise<number> {
  const [row] = await query<{ id: number }>(
    "insert into comments (event, author_name, body, ip_hash) values ($1, $2, $3, $4) returning id",
    [input.event, input.name, input.body, ipHash],
  );
  return row.id;
}

/** Approved comments for one event, newest first. Cached briefly: every page view reads them. */
export function listApprovedComments(event: CommentEvent, limit = 200): Promise<PublicComment[]> {
  return cached(`comments:approved:${event}:${limit}`, 15_000, async () => {
    const rows = await query<CommentRow>(
      "select * from comments where event = $1 and status = 'approved' order by id desc limit $2",
      [event, Math.min(Math.max(limit, 1), 500)],
    );
    return rows.map(toPublic);
  });
}

export async function pendingCommentCount(): Promise<number> {
  const [row] = await query<{ n: number }>("select count(*)::int as n from comments where status = 'pending'");
  return row.n;
}

export async function listCommentsForAdmin(status: CommentStatus, limit: number, offset: number): Promise<AdminComment[]> {
  const rows = await query<CommentRow>(
    `select * from comments where status = $1
     order by ${status === "pending" ? "id asc" : "coalesce(reviewed_at, created_at) desc"}
     limit $2 offset $3`,
    [status, Math.min(limit, 200), offset],
  );
  return rows.map((r) => ({
    ...toPublic(r),
    event: r.event,
    status: r.status,
    reviewedAt: r.reviewed_at ? r.reviewed_at.toISOString() : null,
  }));
}

async function setStatus(ids: number[], from: CommentStatus, to: CommentStatus, adminId: number): Promise<number> {
  const rows = await query<{ id: number }>(
    `update comments set status = $3, reviewed_at = now(), reviewed_by = $4
     where id = any($1::int[]) and status = $2 returning id`,
    [ids, from, to, adminId],
  );
  invalidate("comments:");
  return rows.length;
}

export const approveComments = (ids: number[], adminId: number) => setStatus(ids, "pending", "approved", adminId);
export const rejectComments = (ids: number[], adminId: number) => setStatus(ids, "pending", "rejected", adminId);
/** Takes approved comments off the page. */
export const unapproveComments = (ids: number[], adminId: number) => setStatus(ids, "approved", "rejected", adminId);

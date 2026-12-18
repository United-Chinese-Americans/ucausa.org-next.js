import { afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { query } from "@/lib/rally/db";
import {
  approveComments, createComment, isCommentEvent, listApprovedComments, listCommentsForAdmin, pendingCommentCount,
  rejectComments, unapproveComments,
} from "@/lib/rally/comments";
import { parseComment } from "@/lib/rally/validate";

describe("parseComment", () => {
  const ok = (b: unknown) => parseComment(b, isCommentEvent);

  it("accepts a comment and defaults the name", () => {
    expect(ok({ event: "jacky-liang-funeral", name: "  ", body: "  Rest in peace  " })).toEqual({
      ok: true, value: { event: "jacky-liang-funeral", name: "Anonymous", body: "Rest in peace" },
    });
  });

  it("rejects unknown events, empty or long bodies, and long names", () => {
    expect(ok({ event: "nope", body: "x" }).ok).toBe(false);
    expect(ok({ event: "jacky-liang-funeral", body: "   " }).ok).toBe(false);
    expect(ok({ event: "jacky-liang-funeral", body: "x".repeat(1001) }).ok).toBe(false);
    expect(ok({ event: "jacky-liang-funeral", name: "x".repeat(61), body: "x" }).ok).toBe(false);
    expect(ok({ event: "jacky-liang-funeral", body: 5 }).ok).toBe(false);
    expect(ok(null).ok).toBe(false);
    expect(ok({ event: "jacky-liang-funeral", body: "x", honeypot: "bot" }).ok).toBe(false);
  });
});

const live = !!process.env.INSTANCE_CONNECTION_NAME;

describe.skipIf(!live)("comments", () => {
  const marker = `test-${randomUUID()}`;
  let adminId: number;

  afterAll(async () => {
    await query("delete from comments where body like $1", [`${marker}%`]);
    await query("delete from admins where email like 'test-%@example.com'");
  });

  it("keeps comments hidden until approved, and takes them down again", async () => {
    adminId = (await query<{ id: number }>(
      "insert into admins (email, password_hash) values ($1, 'x') returning id", [`test-${randomUUID()}@example.com`],
    ))[0].id;
    const before = await pendingCommentCount();
    const a = await createComment({ event: "jacky-liang-funeral", name: "Tester", body: `${marker} a` }, "iphash");
    const b = await createComment({ event: "jacky-liang-funeral", name: "Tester", body: `${marker} b` }, "iphash");
    expect(await pendingCommentCount()).toBe(before + 2);
    expect((await listCommentsForAdmin("pending", 200, 0)).map((c) => c.id)).toEqual(expect.arrayContaining([a, b]));

    const visible = async () =>
      (await listApprovedComments("jacky-liang-funeral", 500)).filter((c) => c.body.startsWith(marker)).map((c) => c.id);
    expect(await visible()).toEqual([]);

    expect(await approveComments([a], adminId)).toBe(1);
    expect(await rejectComments([b], adminId)).toBe(1);
    expect(await approveComments([b], adminId)).toBe(0); // rejected comments stay rejected
    expect(await visible()).toEqual([a]);

    expect(await unapproveComments([a], adminId)).toBe(1);
    expect(await visible()).toEqual([]);
  });
});

import { describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { hit } from "@/lib/rally/ratelimit";

const hasDb = !!process.env.INSTANCE_CONNECTION_NAME;

describe.skipIf(!hasDb)("hit", () => {
  it("allows up to the limit within a window, then refuses", async () => {
    const key = `test:${randomUUID()}`;
    const results = [await hit(key, 2, 60), await hit(key, 2, 60), await hit(key, 2, 60)];
    expect(results).toEqual([true, true, false]);
  });
});

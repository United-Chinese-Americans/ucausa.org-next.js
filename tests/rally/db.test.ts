import { describe, expect, it } from "vitest";
import { query } from "@/lib/rally/db";

const hasDb = !!process.env.INSTANCE_CONNECTION_NAME;

describe.skipIf(!hasDb)("database", () => {
  it("connects and sees migrated tables", async () => {
    const rows = await query<{ t: string }>("select to_regclass('public.photos')::text as t");
    expect(rows).toEqual([{ t: "photos" }]);
  });
});

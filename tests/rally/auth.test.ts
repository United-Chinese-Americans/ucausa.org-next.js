import { beforeAll, describe, expect, it } from "vitest";
import { SESSION_TTL_MS, hashPassword, signSession, verifyPassword, verifySession } from "@/lib/rally/auth";

beforeAll(() => {
  process.env.SESSION_SECRET ??= "test-secret-test-secret-test-secret";
});

describe("sessions", () => {
  it("round-trips an admin id", () => {
    expect(verifySession(signSession(5))).toEqual({ adminId: 5 });
  });
  it("rejects a tampered payload", () => {
    const [, sig] = signSession(5).split(".");
    const forged = Buffer.from(JSON.stringify({ a: 1, exp: Date.now() + 1e9 })).toString("base64url");
    expect(verifySession(`${forged}.${sig}`)).toBeNull();
  });
  it("rejects a tampered signature", () => {
    const [payload] = signSession(5).split(".");
    expect(verifySession(`${payload}.AAAA`)).toBeNull();
  });
  it("rejects an expired session", () => {
    const now = Date.now();
    const token = signSession(5, now);
    expect(verifySession(token, now + SESSION_TTL_MS + 1)).toBeNull();
  });
  it("rejects a missing or malformed token", () => {
    expect(verifySession(undefined)).toBeNull();
    expect(verifySession("garbage")).toBeNull();
  });
});

describe("passwords", () => {
  it("verifies the right password and rejects a wrong one", async () => {
    const hash = await hashPassword("correct horse battery");
    expect(await verifyPassword("correct horse battery", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });
});

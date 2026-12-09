import { describe, expect, it, vi } from "vitest";
import { cached, invalidate } from "@/lib/rally/cache";

describe("cached", () => {
  it("serves repeat calls from memory within the TTL", async () => {
    const load = vi.fn(async () => 42);
    expect(await cached("t:a", 1000, load)).toBe(42);
    expect(await cached("t:a", 1000, load)).toBe(42);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("shares one load between concurrent callers", async () => {
    const load = vi.fn(() => new Promise((r) => setTimeout(() => r("x"), 10)));
    await Promise.all([cached("t:b", 1000, load), cached("t:b", 1000, load), cached("t:b", 1000, load)]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("reloads after the TTL and after invalidation by prefix", async () => {
    vi.useFakeTimers();
    const load = vi.fn(async () => 1);
    await cached("t:c", 1000, load);
    vi.advanceTimersByTime(1001);
    await cached("t:c", 1000, load);
    expect(load).toHaveBeenCalledTimes(2);
    invalidate("t:");
    await cached("t:c", 1000, load);
    expect(load).toHaveBeenCalledTimes(3);
    vi.useRealTimers();
  });

  it("does not keep a failed load", async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error("db down")).mockResolvedValueOnce(7);
    await expect(cached("t:d", 1000, load)).rejects.toThrow("db down");
    expect(await cached("t:d", 1000, load)).toBe(7);
  });
});

describe("cache shared across module copies", () => {
  it("invalidating through one copy clears entries cached by another", async () => {
    // Next bundles API routes and pages separately, so each can load its own copy of
    // this module; an admin approval must still clear what the public page cached.
    vi.resetModules();
    const pageCopy = await import("@/lib/rally/cache");
    vi.resetModules();
    const apiCopy = await import("@/lib/rally/cache");
    expect(pageCopy).not.toBe(apiCopy);
    const load = vi.fn(async () => "v");
    await pageCopy.cached("t:shared", 60_000, load);
    apiCopy.invalidate("t:");
    await pageCopy.cached("t:shared", 60_000, load);
    expect(load).toHaveBeenCalledTimes(2);
  });
});

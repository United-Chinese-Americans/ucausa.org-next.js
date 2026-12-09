// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { UnsupportedImageError, compressImage, fitWithin } from "@/lib/rally/compress";

describe("fitWithin", () => {
  it("shrinks a landscape phone photo to 1920 wide", () => {
    expect(fitWithin(4032, 3024, 1920)).toEqual({ width: 1920, height: 1440 });
  });
  it("shrinks a portrait phone photo to 1920 tall", () => {
    expect(fitWithin(3024, 4032, 1920)).toEqual({ width: 1440, height: 1920 });
  });
  it("leaves small images alone", () => {
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
  });
});

describe("compressImage", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("rejects a file the browser cannot decode with UnsupportedImageError", async () => {
    vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new DOMException("bad", "InvalidStateError")));
    await expect(compressImage(new Blob(["nope"], { type: "image/heic" }))).rejects.toBeInstanceOf(UnsupportedImageError);
  });

  it("retries without options when the browser rejects imageOrientation (older iOS)", async () => {
    const bitmap = { width: 4032, height: 3024, close: vi.fn() };
    const create = vi.fn((_: Blob, opts?: object) =>
      opts ? Promise.reject(new TypeError("bad enum value")) : Promise.resolve(bitmap),
    );
    vi.stubGlobal("createImageBitmap", create);
    const ctx = { drawImage: vi.fn() };
    const canvas = {
      width: 0, height: 0, getContext: () => ctx,
      toBlob: (cb: (b: Blob) => void) => cb(new Blob(["x"], { type: "image/jpeg" })),
    };
    vi.spyOn(document, "createElement").mockReturnValue(canvas as unknown as HTMLCanvasElement);
    const out = await compressImage(new Blob(["x"], { type: "image/jpeg" }));
    expect(create).toHaveBeenCalledTimes(2);
    expect(create.mock.calls[1][1]).toBeUndefined();
    expect(out).toMatchObject({ width: 1920, height: 1440 });
    vi.restoreAllMocks();
  });
});

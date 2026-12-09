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
});

import { describe, expect, it } from "vitest";
import { publicUrl } from "@/lib/rally/public-url";

describe("publicUrl", () => {
  it("builds a storage.googleapis.com URL in the public bucket, encoding each segment", () => {
    expect(publicUrl("national-rally-photos/a b.jpg")).toBe(
      "https://storage.googleapis.com/objects.ucausa.org/national-rally-photos/a%20b.jpg",
    );
  });
});

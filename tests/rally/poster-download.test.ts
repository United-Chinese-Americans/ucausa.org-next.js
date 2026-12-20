import { describe, expect, it } from "vitest";
import { attachmentHeader, checkPosterUrl, posterDownloadHref } from "@/lib/rally/poster-download";

const base = "https://storage.googleapis.com/objects.ucausa.org/national-jacky-liang-day-posters/";

describe("poster download", () => {
  it("accepts our posters, including submissions", () => {
    expect(checkPosterUrl(`${base}cover20261220.png`)).toBe(`${base}cover20261220.png`);
    expect(checkPosterUrl(`${base}submissions/abc.jpg`)).toBe(`${base}submissions/abc.jpg`);
  });

  it("rejects anything else", () => {
    expect(checkPosterUrl(null)).toBeNull();
    expect(checkPosterUrl("not a url")).toBeNull();
    expect(checkPosterUrl("https://evil.example/national-jacky-liang-day-posters/x.png")).toBeNull();
    expect(checkPosterUrl("https://storage.googleapis.com/objects.ucausa.org/national-rally-photos/x.jpg")).toBeNull();
    expect(checkPosterUrl(`${base}%2e%2e/private.png`)).toBeNull();
    expect(checkPosterUrl(`${base}x.png?alt=1`)).toBeNull();
  });

  it("builds a same-origin link and a safe attachment header", () => {
    expect(posterDownloadHref(`${base}cover.png`)).toBe(`/api/poster?url=${encodeURIComponent(`${base}cover.png`)}`);
    expect(attachmentHeader(`${base}cover.png`)).toBe(`attachment; filename="cover.png"; filename*=UTF-8''cover.png`);
    expect(attachmentHeader(`${base}%E6%B5%B7%E6%8A%A5.png`)).toContain("filename*=UTF-8''%E6%B5%B7%E6%8A%A5.png");
  });
});

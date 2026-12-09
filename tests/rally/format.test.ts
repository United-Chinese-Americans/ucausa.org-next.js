import { describe, expect, it } from "vitest";
import { COMING_SOON, dateBlock, formatRallyTime, localToUtcIso, mapsUrl, splitOnline } from "@/lib/rally/format";

describe("formatRallyTime", () => {
  it("shows the rally's own time zone (Pacific)", () => {
    expect(formatRallyTime("2026-12-12T22:00:00Z", "America/Los_Angeles", null)).toBe("Sat, Dec 12 · 2:00 PM PST");
  });
  it("shows the rally's own time zone (Eastern)", () => {
    expect(formatRallyTime("2026-12-12T22:00:00Z", "America/New_York", null)).toBe("Sat, Dec 12 · 5:00 PM EST");
  });
  it("prefers the written time note when there is one", () => {
    expect(formatRallyTime("2026-12-12T22:00:00Z", "America/New_York", "Sat, Dec 12 · 5–7 PM EST")).toBe("Sat, Dec 12 · 5–7 PM EST");
    expect(formatRallyTime(null, "America/New_York", "Time TBA")).toBe("Time TBA");
  });
  it("says details are coming when nothing is known", () => {
    expect(formatRallyTime(null, "America/New_York", null)).toBe(COMING_SOON);
    expect(COMING_SOON).toBe("Details coming soon / 详情即将公布");
  });
});

describe("dateBlock", () => {
  it("gives month, day and Chinese weekday in the rally's zone", () => {
    expect(dateBlock("2026-12-13T02:00:00Z", "America/Los_Angeles")).toEqual({ month: "12 月", day: "12", weekday: "周六" });
  });
  it("defaults to 12/12 when the time is unknown", () => {
    expect(dateBlock(null, "America/New_York")).toEqual({ month: "12 月", day: "12", weekday: "周六" });
  });
});

describe("mapsUrl", () => {
  it("builds a Google Maps search link", () => {
    expect(mapsUrl("6023 Fort Hamilton Pkwy, Brooklyn")).toBe(
      "https://www.google.com/maps/search/?api=1&query=6023%20Fort%20Hamilton%20Pkwy%2C%20Brooklyn",
    );
  });
});

describe("localToUtcIso", () => {
  it("converts a wall-clock time in a zone to UTC", () => {
    expect(localToUtcIso("2026-12-12T13:00", "America/Chicago")).toBe("2026-12-12T19:00:00.000Z");
    expect(localToUtcIso("2026-07-04T13:00", "America/New_York")).toBe("2026-07-04T17:00:00.000Z");
  });
});

import { utcToLocal } from "@/lib/rally/format";

describe("utcToLocal", () => {
  it("shows a UTC instant as wall-clock time in the zone, for datetime-local inputs", () => {
    expect(utcToLocal("2026-12-12T19:00:00.000Z", "America/Chicago")).toBe("2026-12-12T13:00");
    expect(utcToLocal(null, "America/Chicago")).toBe("");
  });
});

describe("splitOnline", () => {
  it("separates rallies with no state (online) from in-person ones, keeping order", () => {
    const list = [{ slug: "a", state: "MA" }, { slug: "online", state: "" }, { slug: "b", state: "TX" }];
    expect(splitOnline(list)).toEqual({
      online: [{ slug: "online", state: "" }],
      inPerson: [{ slug: "a", state: "MA" }, { slug: "b", state: "TX" }],
    });
  });
});

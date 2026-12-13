import { describe, expect, it } from "vitest";
import { SEED_RALLIES } from "@/lib/rally/seed-data";

// Files in gs://objects.ucausa.org/national-jacky-liang-day-posters/ on 2026-12-08.
const BUCKET_POSTERS = [
  "atlanta1.jpg", "austin1.jpg", "austin2.jpg", "bay-area.jpg", "boston1.jpg",
  "cherry-hill-nj1.jpg", "chicago1.jpg", "chicago2.jpg", "chicago3.jpg", "cover.png",
  "dallas-fort-worth1.png", "dc1.jpg", "dc2.jpg", "houston1.png", "houston2.jpg",
  "iowa-city1.jpg", "iowa-city2.jpg", "livingston-nj1.png", "losangeles1.jpg",
  "online.jpg", "princeton-nj1.jpg",
];

// Cities printed on the national poster (public/assets/jacky_liang_day.png).
// Cherry Hill is not on the poster but is kept (its rally is on Dec 19).
const POSTER_CITIES = [
  "Seattle", "Portland", "Salt Lake City", "Denver", "San Francisco", "Los Angeles", "San Diego",
  "Oakland", "Dublin", "Fremont", "Cupertino", "San José", "Dallas", "Austin", "Houston",
  "Iowa City", "Minneapolis", "St. Paul", "Madison", "Chicago", "Grand Rapids", "Cleveland",
  "Pittsburgh", "Albany", "Boston", "New York City", "Philadelphia", "Washington", "Raleigh",
  "Charlotte", "Columbia", "Atlanta", "Orlando", "Miami", "Memphis", "Columbus", "Cincinnati",
  "Livingston", "Princeton", "Cherry Hill", "Silicon Valley", "Irvine", "Phoenix", "Des Moines",
  "Wichita", "Kansas City", "Richmond Heights", "Indianapolis", "Detroit", "Buffalo", "Burlington",
  "Westchester", "Nassau County", "Millburn", "Cary", "Tampa", "Hawaii",
];

const BAY_AREA = ["Oakland", "Dublin", "Fremont", "Cupertino", "San José", "San Francisco", "Silicon Valley"];

describe("SEED_RALLIES", () => {
  it("includes every city on the national poster", () => {
    const cities = SEED_RALLIES.map((r) => r.city);
    for (const city of POSTER_CITIES) expect(cities, city).toContain(city);
  });

  it("has unique slugs", () => {
    const slugs = SEED_RALLIES.map((r) => r.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("uses valid IANA time zones", () => {
    for (const r of SEED_RALLIES) {
      expect(() => new Intl.DateTimeFormat("en-US", { timeZone: r.timezone }), r.slug).not.toThrow();
    }
  });

  it("only references posters that exist in the bucket", () => {
    for (const r of SEED_RALLIES) for (const p of r.posters) expect(BUCKET_POSTERS, r.slug).toContain(p);
  });

  it("assigns every bucket poster except the cover to a rally", () => {
    const used = new Set(SEED_RALLIES.flatMap((r) => r.posters));
    for (const p of BUCKET_POSTERS.filter((p) => p !== "cover.png")) expect(used.has(p), p).toBe(true);
  });

  it("groups the Bay Area cities and gives them the Bay Area poster", () => {
    for (const city of BAY_AREA) {
      const rally = SEED_RALLIES.find((r) => r.city === city)!;
      expect(rally.regionLabel, city).toBe("Bay Area");
      expect(rally.posters, city).toContain("bay-area.jpg");
    }
  });

  it("gives every in-person rally map coordinates and a start time that parses", () => {
    for (const r of SEED_RALLIES) {
      if (r.slug !== "online") {
        expect(typeof r.lat, r.slug).toBe("number");
        expect(typeof r.lng, r.slug).toBe("number");
      }
      if (r.startsAt) expect(Number.isNaN(Date.parse(r.startsAt)), r.slug).toBe(false);
    }
  });
});

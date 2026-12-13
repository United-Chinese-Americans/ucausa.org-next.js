import { describe, expect, it } from "vitest";
import { regionOf } from "@/lib/rally/regions";
import { STATE_BOXES, VB, locate, rallyPlaces } from "@/lib/rally/map-geo";
import { geocodeRally } from "@/lib/rally/geocode";

const inBox = (p: { x: number; y: number }, b: { x: number; y: number; w: number; h: number }) =>
  p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

describe("regionOf", () => {
  it("reads US states however they are typed", () => {
    for (const s of ["NY", "ny", "New York", " new york ", "NY, USA"]) expect(regionOf(s), s).toEqual({ country: "US", code: "NY" });
    expect(regionOf("CA")).toEqual({ country: "US", code: "CA" });
    expect(regionOf("Washington DC")?.code).toBe("DC");
    expect(regionOf("Alaska")?.code).toBe("AK");
  });

  it("reads Canadian provinces and plain Canada", () => {
    expect(regionOf("ON")).toEqual({ country: "CA", code: "ON" });
    expect(regionOf("British Columbia")).toEqual({ country: "CA", code: "BC" });
    expect(regionOf("Québec")).toEqual({ country: "CA", code: "QC" });
    expect(regionOf("Ontario, Canada")).toEqual({ country: "CA", code: "ON" });
    expect(regionOf("Canada")).toEqual({ country: "CA", code: null });
    expect(regionOf("加拿大")).toEqual({ country: "CA", code: null });
  });

  it("returns null for blank (Online) and unknown text", () => {
    expect(regionOf("")).toBeNull();
    expect(regionOf("Narnia")).toBeNull();
  });
});

describe("locate", () => {
  it("puts Alaska rallies in the Alaska box, with or without coordinates", () => {
    const anchorage = locate({ state: "AK", lat: 61.2181, lng: -149.9003 })!;
    expect(anchorage.box).toBe("AK");
    expect(inBox(anchorage, STATE_BOXES.AK)).toBe(true);
    const noCoords = locate({ state: "Alaska", lat: null, lng: null })!;
    expect(inBox(noCoords, STATE_BOXES.AK)).toBe(true);
  });

  it("puts Hawaii rallies in the Hawaii box", () => {
    const honolulu = locate({ state: "HI", lat: 21.3069, lng: -157.8583 })!;
    expect(inBox(honolulu, STATE_BOXES.HI)).toBe(true);
  });

  it("puts Canadian cities north of the border, inside the map", () => {
    const toronto = locate({ state: "ON", lat: 43.6532, lng: -79.3832 })!;
    const buffalo = locate({ state: "NY", lat: 42.8864, lng: -78.8784 })!;
    expect(toronto.box).toBeNull();
    expect(Math.abs(toronto.x - buffalo.x)).toBeLessThan(15);
    expect(toronto.y).toBeLessThan(buffalo.y);
    const vancouver = locate({ state: "BC", lat: 49.2827, lng: -123.1207 })!;
    expect(vancouver.x).toBeGreaterThan(VB.x);
    expect(vancouver.y).toBeGreaterThan(VB.y);
    // Without coordinates: the province's main city.
    expect(locate({ state: "Canada", lat: null, lng: null })).toEqual(locate({ state: "ON", lat: 43.6532, lng: -79.3832 }));
  });

  it("places a rally with no coordinates in the middle of its state", () => {
    const co = locate({ state: "Colorado", lat: null, lng: null })!;
    const denver = locate({ state: "CO", lat: 39.7392, lng: -104.9903 })!;
    expect(Math.hypot(co.x - denver.x, co.y - denver.y)).toBeLessThan(40);
    expect(co.box).toBeNull();
  });

  it("leaves Online and unknown places without coordinates off the map", () => {
    expect(locate({ state: "", lat: null, lng: null })).toBeNull();
    expect(locate({ state: "Narnia", lat: null, lng: null })).toBeNull();
  });
});

describe("rallyPlaces", () => {
  it("colours states by code and notes Canada", () => {
    const { states, canada } = rallyPlaces([{ state: "new york" }, { state: "AK" }, { state: "Ontario" }, { state: "" }]);
    expect([...states].sort()).toEqual(["AK", "NY"]);
    expect(canada).toBe(true);
  });
});

describe("geocodeRally", () => {
  it("doesn't call out to the internet from tests", async () => {
    expect(await geocodeRally({ city: "Toronto", state: "ON" })).toBeNull();
  });
});

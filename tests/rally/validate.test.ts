import { describe, expect, it } from "vitest";
import { clientIp, hashIp, parsePhotoBatch, parseRallySubmission } from "@/lib/rally/validate";

const batch = (over: Record<string, unknown> = {}) => ({
  count: 3, city: "Boston", state: "MA", rallyId: 5, name: "Amy", caption: "We were there",
  consent: true, honeypot: "", ...over,
});

describe("parsePhotoBatch", () => {
  it("accepts 1 and 9 photos", () => {
    expect(parsePhotoBatch(batch({ count: 1 })).ok).toBe(true);
    expect(parsePhotoBatch(batch({ count: 9 })).ok).toBe(true);
  });
  it("rejects 0 and 10 photos", () => {
    expect(parsePhotoBatch(batch({ count: 0 })).ok).toBe(false);
    expect(parsePhotoBatch(batch({ count: 10 })).ok).toBe(false);
  });
  it("rejects a missing city", () => {
    expect(parsePhotoBatch(batch({ city: "  " })).ok).toBe(false);
  });
  it("turns a blank name into Anonymous", () => {
    const r = parsePhotoBatch(batch({ name: "   " }));
    expect(r.ok && r.value.name).toBe("Anonymous");
  });
  it("accepts a 200-character caption and rejects 201", () => {
    expect(parsePhotoBatch(batch({ caption: "x".repeat(200) })).ok).toBe(true);
    expect(parsePhotoBatch(batch({ caption: "x".repeat(201) })).ok).toBe(false);
  });
  it("requires consent to be exactly true", () => {
    expect(parsePhotoBatch(batch({ consent: false })).ok).toBe(false);
    expect(parsePhotoBatch(batch({ consent: "true" })).ok).toBe(false);
  });
  it("rejects a filled honeypot", () => {
    expect(parsePhotoBatch(batch({ honeypot: "http://spam" })).ok).toBe(false);
  });
  it("treats a missing rallyId as null", () => {
    const r = parsePhotoBatch(batch({ rallyId: undefined }));
    expect(r.ok && r.value.rallyId).toBe(null);
  });
  it("rejects a non-object body", () => {
    expect(parsePhotoBatch(null).ok).toBe(false);
  });
});

const submission = (over: Record<string, unknown> = {}) => ({
  city: "Albany", state: "NY", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
  venueAddress: "Empire State Plaza, Albany, NY", organizerContact: "Jane, 518-555-0100",
  rsvpUrl: "https://example.org/rsvp", hasPoster: false, honeypot: "", ...over,
});

describe("parseRallySubmission", () => {
  it("accepts a complete submission", () => {
    expect(parseRallySubmission(submission()).ok).toBe(true);
  });
  it("rejects a javascript: RSVP link and accepts an empty one as null", () => {
    expect(parseRallySubmission(submission({ rsvpUrl: "javascript:alert(1)" })).ok).toBe(false);
    const r = parseRallySubmission(submission({ rsvpUrl: "" }));
    expect(r.ok && r.value.rsvpUrl).toBe(null);
  });
  it("rejects an unknown time zone", () => {
    expect(parseRallySubmission(submission({ timezone: "Mars/Olympus" })).ok).toBe(false);
  });
  it("rejects a malformed local time", () => {
    expect(parseRallySubmission(submission({ startsAtLocal: "noon" })).ok).toBe(false);
  });
  it("requires a supported poster type when a poster is attached", () => {
    expect(parseRallySubmission(submission({ hasPoster: true, posterType: "image/gif" })).ok).toBe(false);
    expect(parseRallySubmission(submission({ hasPoster: true, posterType: "image/png" })).ok).toBe(true);
  });
  it("requires organizer contact", () => {
    expect(parseRallySubmission(submission({ organizerContact: "" })).ok).toBe(false);
  });
});

describe("clientIp / hashIp", () => {
  const req = (headers: Record<string, string>) => new Request("http://x", { headers });
  it("ignores a spoofed leftmost X-Forwarded-For hop and uses the one Google appended", () => {
    expect(clientIp(req({ "x-forwarded-for": "6.6.6.6, 1.2.3.4" }))).toBe("1.2.3.4");
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4" }))).toBe("1.2.3.4");
  });
  it("trusts CF-Connecting-IP only when the request came through Cloudflare", () => {
    // Via Cloudflare: the last hop is a Cloudflare edge address.
    expect(clientIp(req({ "x-forwarded-for": "9.9.9.9, 1.2.3.4, 172.70.1.1", "cf-connecting-ip": "1.2.3.4" }))).toBe("1.2.3.4");
    expect(clientIp(req({ "x-forwarded-for": "1.2.3.4, 2606:4700:10::ac43:1", "cf-connecting-ip": "1.2.3.4" }))).toBe("1.2.3.4");
    // Straight to Cloud Run with a forged header: ignored.
    expect(clientIp(req({ "x-forwarded-for": "5.5.5.5", "cf-connecting-ip": "7.7.7.7" }))).toBe("5.5.5.5");
  });
  it("hashes deterministically without exposing the address", () => {
    expect(hashIp("1.2.3.4")).toBe(hashIp("1.2.3.4"));
    expect(hashIp("1.2.3.4")).not.toContain("1.2.3.4");
  });
});

import { parseRallyEdit } from "@/lib/rally/validate";

const edit = (over: Record<string, unknown> = {}) => ({
  city: "Albany", state: "NY", regionLabel: "", lat: "42.65", lng: "-73.75", startsAtLocal: "2026-12-12T13:00",
  timezone: "America/New_York", timeNote: "", venueName: "Plaza", venueAddress: "1 Main St", organizer: "",
  contact: "", rsvpUrl: "", status: "published", ...over,
});

describe("parseRallyEdit", () => {
  it("turns blank optional fields into null and numbers into numbers", () => {
    const r = parseRallyEdit(edit());
    expect(r.ok && r.value).toMatchObject({ regionLabel: null, lat: 42.65, lng: -73.75, organizer: null, rsvpUrl: null });
  });
  it("allows an unknown time", () => {
    const r = parseRallyEdit(edit({ startsAtLocal: "" }));
    expect(r.ok && r.value.startsAtLocal).toBe(null);
  });
  it("rejects a bad status, bad coordinates and a javascript: link", () => {
    expect(parseRallyEdit(edit({ status: "live" })).ok).toBe(false);
    expect(parseRallyEdit(edit({ lat: "abc" })).ok).toBe(false);
    expect(parseRallyEdit(edit({ rsvpUrl: "javascript:alert(1)" })).ok).toBe(false);
  });
  it("keeps the id when editing", () => {
    const r = parseRallyEdit(edit({ id: 7 }));
    expect(r.ok && r.value.id).toBe(7);
  });
});

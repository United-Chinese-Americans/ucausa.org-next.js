// Turns the free-text "state" organizers and admins type ("NY", "new york", "Ontario",
// "BC", "Canada") into a country and a two-letter code, so the map can colour the right
// state and place rallies that have no coordinates yet.

const US: Record<string, string> = {
  AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado",
  CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia",
  HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky",
  LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota",
  MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire",
  NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota",
  OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island",
  SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont",
  VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming",
};

/** Canadian provinces and territories, with a city to place a rally that has no coordinates. */
const CANADA: Record<string, { name: string; lat: number; lng: number }> = {
  AB: { name: "Alberta", lat: 51.0447, lng: -114.0719 },
  BC: { name: "British Columbia", lat: 49.2827, lng: -123.1207 },
  MB: { name: "Manitoba", lat: 49.8951, lng: -97.1384 },
  NB: { name: "New Brunswick", lat: 45.9636, lng: -66.6431 },
  NL: { name: "Newfoundland and Labrador", lat: 47.5615, lng: -52.7126 },
  NS: { name: "Nova Scotia", lat: 44.6488, lng: -63.5752 },
  NT: { name: "Northwest Territories", lat: 62.454, lng: -114.3718 },
  NU: { name: "Nunavut", lat: 63.7467, lng: -68.517 },
  ON: { name: "Ontario", lat: 43.6532, lng: -79.3832 },
  PE: { name: "Prince Edward Island", lat: 46.2382, lng: -63.1311 },
  QC: { name: "Quebec", lat: 45.5019, lng: -73.5674 },
  SK: { name: "Saskatchewan", lat: 52.1332, lng: -106.67 },
  YT: { name: "Yukon", lat: 60.7212, lng: -135.0568 },
};
/** Toronto, for a rally whose province isn't given. */
const CANADA_DEFAULT = CANADA.ON;

export type Region = { country: "US" | "CA"; code: string | null };

const clean = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");

const lookup = new Map<string, Region>();
for (const [code, name] of Object.entries(US)) {
  lookup.set(clean(code), { country: "US", code });
  lookup.set(clean(name), { country: "US", code });
}
lookup.set("washingtondc", { country: "US", code: "DC" });
for (const [code, { name }] of Object.entries(CANADA)) {
  // "CA" means California; Canadian two-letter codes don't clash with US ones.
  lookup.set(clean(code), { country: "CA", code });
  lookup.set(clean(name), { country: "CA", code });
}
for (const alias of ["canada", "can", "加拿大"]) lookup.set(clean(alias) || alias, { country: "CA", code: null });

/**
 * The country and code for a typed state or province, or null when it isn't recognised
 * (or is blank, as for Online). Accepts "ON, Canada" and "Toronto, Ontario" style text too.
 */
export function regionOf(state: string): Region | null {
  const whole = lookup.get(clean(state)) ?? lookup.get(state.trim());
  if (whole) return whole;
  const parts = state.split(/[,/·|]/).map((p) => p.trim()).filter(Boolean);
  const found = parts.map((p) => lookup.get(clean(p)) ?? lookup.get(p)).filter((r): r is Region => !!r);
  // Prefer the part that names a province or state over a bare "Canada".
  return found.find((r) => r.code) ?? found[0] ?? null;
}

/** Where to put a Canadian rally that has no coordinates: its province's main city. */
export function canadaFallback(code: string | null): { lat: number; lng: number } {
  return (code && CANADA[code]) || CANADA_DEFAULT;
}

// Finds map coordinates for a rally that was saved without them (organizer submissions
// never have them, and admins often leave them blank), so it still gets a dot on the map.
// Uses OpenStreetMap's Nominatim: free, no key, fine for the handful of saves a day we
// make (their policy: at most one request a second, with an identifying User-Agent).
import { regionOf } from "./regions";

const ENDPOINT = "https://nominatim.openstreetmap.org/search";
const USER_AGENT = "ucausa.org national rally map (https://ucausa.org)";
const TIMEOUT_MS = 5000;

type Hit = { lat: string; lon: string };

async function search(q: string, countryCode: string | null): Promise<{ lat: number; lng: number } | null> {
  const url = new URL(ENDPOINT);
  url.searchParams.set("q", q);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  if (countryCode) url.searchParams.set("countrycodes", countryCode);
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, "Accept-Language": "en" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) return null;
  const [hit] = (await res.json()) as Hit[];
  if (!hit) return null;
  const lat = Number(hit.lat);
  const lng = Number(hit.lon);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
}

/**
 * Coordinates for a rally's venue, or failing that its city; null when nothing is found
 * or the lookup fails. Never throws: a rally without coordinates is still saved, and the
 * map then places it in the middle of its state.
 */
export async function geocodeRally(r: {
  city: string;
  state: string;
  venueAddress?: string | null;
}): Promise<{ lat: number; lng: number } | null> {
  // Tests and local scripts don't call out to the internet.
  if (process.env.VITEST || process.env.NODE_ENV === "test") return null;
  if (!r.city.trim() || /^online$/i.test(r.city.trim())) return null;
  const region = regionOf(r.state);
  const country = region?.country === "CA" ? "ca" : region?.country === "US" ? "us" : null;
  try {
    if (r.venueAddress?.trim()) {
      const byAddress = await search(r.venueAddress, country);
      if (byAddress) return byAddress;
    }
    return await search([r.city, r.state].filter((s) => s.trim()).join(", "), country);
  } catch {
    return null;
  }
}

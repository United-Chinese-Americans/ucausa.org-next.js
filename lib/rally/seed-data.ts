// Rally cities for National Jacky Liang Day (12/12/2026), taken from the national poster
// (public/assets/jacky_liang_day.png) and the city posters in
// gs://objects.ucausa.org/national-jacky-liang-day-posters/. Details were read off each
// city's poster; cities without a poster yet show "Details coming soon" until an admin
// fills them in at /admin/rallies. Re-running `npm run db:seed` overwrites these rows.

export type SeedRally = {
  slug: string;
  city: string;
  state: string;
  regionLabel?: string;
  lat: number | null;
  lng: number | null;
  timezone: string;
  /** ISO 8601 with offset. */
  startsAt?: string;
  timeNote?: string;
  venueName?: string;
  venueAddress?: string;
  organizer?: string;
  contact?: string;
  rsvpUrl?: string;
  /** File names under national-jacky-liang-day-posters/, best poster first. */
  posters: string[];
};

const ET = "America/New_York";
const CT = "America/Chicago";
const MT = "America/Denver";
const PT = "America/Los_Angeles";
const AZ = "America/Phoenix";
const HT = "Pacific/Honolulu";

/** For rallies whose posters give different times. */
const SEE_POSTERS = "Sat, Dec 12 · see posters for time / 时间见海报";

const BAY = { regionLabel: "Bay Area", timezone: PT, posters: ["bay-area.jpg"] };

export const SEED_RALLIES: SeedRally[] = [
  // West
  { slug: "seattle", city: "Seattle", state: "WA", lat: 47.6062, lng: -122.3321, timezone: PT, posters: [] },
  { slug: "portland", city: "Portland", state: "OR", lat: 45.5152, lng: -122.6784, timezone: PT, posters: [] },
  { slug: "phoenix", city: "Phoenix", state: "AZ", lat: 33.4484, lng: -112.074, timezone: AZ, posters: [] },
  { slug: "salt-lake-city", city: "Salt Lake City", state: "UT", lat: 40.7608, lng: -111.891, timezone: MT, posters: [] },
  { slug: "denver", city: "Denver", state: "CO", lat: 39.7392, lng: -104.9903, timezone: MT, posters: [] },
  {
    ...BAY, slug: "san-francisco", city: "San Francisco", state: "CA", lat: 37.7946, lng: -122.4077,
    startsAt: "2026-12-12T10:00:00-08:00", venueAddress: "843 Stockton Street, San Francisco, CA",
    organizer: "Chinese Consolidated Benevolent Association of America",
  },
  {
    ...BAY, slug: "oakland", city: "Oakland", state: "CA", lat: 37.8003, lng: -122.2724,
    startsAt: "2026-12-12T12:00:00-08:00", venueName: "Oakland Chinatown — Pacific Renaissance Plaza",
    venueAddress: "388 9th St, Oakland, CA 94607", organizer: "Carl Chan",
  },
  {
    ...BAY, slug: "dublin", city: "Dublin", state: "CA", lat: 37.7159, lng: -121.8749,
    startsAt: "2026-12-13T15:00:00-08:00", venueName: "Emerald Glen Park",
    venueAddress: "4201 Central Pkwy, Dublin, CA 94568", organizer: "Sherry Hu, Ben He, Kathy Zhu",
  },
  {
    ...BAY, slug: "fremont", city: "Fremont", state: "CA", lat: 37.5535, lng: -121.9805,
    startsAt: "2026-12-12T15:30:00-08:00", timeNote: "Sat, Dec 12 · 3:30–4:30 PM PST",
    venueAddress: "Paseo Padre Pkwy & Walnut Ave, Fremont, CA", organizer: "CBC",
  },
  {
    ...BAY, slug: "cupertino", city: "Cupertino", state: "CA", lat: 37.3177, lng: -122.0287,
    startsAt: "2026-12-12T10:00:00-08:00", venueName: "Cupertino Library",
    venueAddress: "10800 Torre Ave., Cupertino, CA 95014", organizer: "Multiple community organizers",
  },
  {
    ...BAY, slug: "san-jose", city: "San José", state: "CA", lat: 37.3377, lng: -121.8857,
    startsAt: "2026-12-12T12:00:00-08:00", venueName: "San José City Hall (Silicon Valley)",
    venueAddress: "200 E. Santa Clara St., San José, CA 95113", organizer: "SVCA",
  },
  {
    ...BAY, slug: "silicon-valley", city: "Silicon Valley", state: "CA", lat: 37.3688, lng: -122.0363,
  },
  {
    slug: "los-angeles", city: "Los Angeles", state: "CA", lat: 34.0537, lng: -118.2428, timezone: PT,
    startsAt: "2026-12-12T11:00:00-08:00", venueName: "Los Angeles City Hall / Grand Park",
    venueAddress: "200 N Spring St, Los Angeles, CA 90012",
    organizer: "United Chinese Americans (UCA) with CCBALA, Chinese American Federation, Roundtable of Chinese American Organizations, IAPAC. Free shuttle 10am–1pm from Superco (Monterey Park), Shunfat (San Gabriel), Golden Dragon (Chinatown).",
    posters: ["losangeles1.jpg"],
  },
  { slug: "irvine", city: "Irvine", state: "CA", lat: 33.6846, lng: -117.8265, timezone: PT, posters: [] },
  { slug: "san-diego", city: "San Diego", state: "CA", lat: 32.7157, lng: -117.1611, timezone: PT, posters: [] },

  // Texas
  {
    slug: "dallas", city: "Dallas", state: "TX", lat: 33.0198, lng: -96.6989, timezone: CT,
    startsAt: "2026-12-12T14:00:00-06:00", timeNote: "Sat, Dec 12 · 2:00–3:00 PM CST",
    venueName: "Z Tao Marketplace Plaza (Dallas–Fort Worth)", venueAddress: "2049 Coit Rd. Unit 300, Plano, TX 75075",
    organizer: "ACP Foundation, Texas Chinese American Chamber of Commerce, United Chinese Americans (UCA)",
    posters: ["dallas-fort-worth1.png"],
  },
  {
    slug: "austin", city: "Austin", state: "TX", lat: 30.2716, lng: -97.7469, timezone: CT,
    startsAt: "2026-12-12T11:30:00-06:00", timeNote: SEE_POSTERS,
    venueName: "Wooldridge Square", venueAddress: "900 Guadalupe St., Austin, TX",
    organizer: "Asian American Cultural Center, Austin Chinese-American Network, Texas Asian American Association, Asian Texans for Justice Action Fund",
    posters: ["austin1.jpg", "austin2.jpg"],
  },
  {
    slug: "houston", city: "Houston", state: "TX", lat: 29.7499, lng: -95.4614, timezone: CT,
    startsAt: "2026-12-12T13:00:00-06:00", timeNote: "Sat, Dec 12 · 1:00–4:00 PM CST",
    venueName: "The Galleria area", venueAddress: "Post Oak Blvd & Westheimer Rd, Houston, TX",
    organizer: "大休斯顿地区侨团社区组织 (Greater Houston community organizations)",
    posters: ["houston2.jpg", "houston1.png"],
  },

  // Midwest
  {
    slug: "iowa-city", city: "Iowa City", state: "IA", lat: 41.6589, lng: -91.5338, timezone: CT,
    timeNote: SEE_POSTERS, venueName: "Ped Mall",
    venueAddress: "Pedestrian Mall, Downtown Iowa City, IA",
    organizer: "United Chinese Americans, Iowa City Area Chinese Association, Chinese Church of Iowa City, APAPA Eastern Iowa",
    posters: ["iowa-city2.jpg", "iowa-city1.jpg"],
  },
  { slug: "des-moines", city: "Des Moines", state: "IA", lat: 41.5868, lng: -93.625, timezone: CT, posters: [] },
  { slug: "twin-cities", city: "Minneapolis", state: "MN", lat: 44.9778, lng: -93.265, timezone: CT, posters: [] },
  { slug: "st-paul", city: "St. Paul", state: "MN", lat: 44.9537, lng: -93.09, timezone: CT, posters: [] },
  { slug: "madison", city: "Madison", state: "WI", lat: 43.0731, lng: -89.4012, timezone: CT, posters: [] },
  {
    slug: "chicago", city: "Chicago", state: "IL", lat: 41.8502, lng: -87.6324, timezone: CT,
    startsAt: "2026-12-12T13:00:00-06:00", venueName: "Allen Lee Plaza (You Are Beautiful) — peace rally & march to Chinatown Square",
    venueAddress: "2301 S Wentworth Ave, Chicago, IL 60616",
    organizer: "Chinese American Association of Greater Chicago (CAAGC), UCA Illinois and Chicago community organizations",
    posters: ["chicago3.jpg", "chicago1.jpg", "chicago2.jpg"],
  },
  { slug: "wichita", city: "Wichita", state: "KS", lat: 37.6872, lng: -97.3301, timezone: CT, posters: [] },
  { slug: "kansas-city", city: "Kansas City", state: "MO", lat: 39.0997, lng: -94.5786, timezone: CT, posters: [] },
  { slug: "richmond-heights-mo", city: "Richmond Heights", state: "MO", lat: 38.6287, lng: -90.3196, timezone: CT, posters: [] },
  { slug: "indianapolis", city: "Indianapolis", state: "IN", lat: 39.7684, lng: -86.1581, timezone: ET, posters: [] },
  { slug: "detroit", city: "Detroit", state: "MI", lat: 42.3314, lng: -83.0458, timezone: ET, posters: [] },
  { slug: "grand-rapids", city: "Grand Rapids", state: "MI", lat: 42.9634, lng: -85.6681, timezone: ET, posters: [] },
  { slug: "cleveland", city: "Cleveland", state: "OH", lat: 41.4993, lng: -81.6944, timezone: ET, posters: [] },
  { slug: "columbus", city: "Columbus", state: "OH", lat: 39.9612, lng: -82.9988, timezone: ET, posters: [] },
  { slug: "cincinnati", city: "Cincinnati", state: "OH", lat: 39.1031, lng: -84.512, timezone: ET, posters: [] },
  { slug: "memphis", city: "Memphis", state: "TN", lat: 35.1495, lng: -90.049, timezone: CT, posters: [] },

  // Northeast
  { slug: "pittsburgh", city: "Pittsburgh", state: "PA", lat: 40.4406, lng: -79.9959, timezone: ET, posters: [] },
  { slug: "buffalo", city: "Buffalo", state: "NY", lat: 42.8864, lng: -78.8784, timezone: ET, posters: [] },
  { slug: "burlington-vt", city: "Burlington", state: "VT", lat: 44.4759, lng: -73.2121, timezone: ET, posters: [] },
  { slug: "albany", city: "Albany", state: "NY", lat: 42.6526, lng: -73.7562, timezone: ET, posters: [] },
  {
    slug: "boston", city: "Boston", state: "MA", lat: 42.3505, lng: -71.0603, timezone: ET,
    startsAt: "2026-12-12T15:00:00-05:00", venueName: "Chinatown Gateway",
    venueAddress: "Beach St & Hudson St, Boston, MA",
    organizer: "New England Chinese American Alliance, United Chinese Americans, APAPA and Greater Boston community organizations",
    posters: ["boston1.jpg"],
  },
  { slug: "westchester", city: "Westchester", state: "NY", lat: 41.034, lng: -73.7629, timezone: ET, posters: [] },
  { slug: "nassau-county", city: "Nassau County", state: "NY", lat: 40.7493, lng: -73.6407, timezone: ET, posters: [] },
  { slug: "new-york-city", city: "New York City", state: "NY", lat: 40.7128, lng: -74.006, timezone: ET, posters: [] },
  {
    slug: "livingston-nj", city: "Livingston", state: "NJ", lat: 40.7959, lng: -74.3149, timezone: ET,
    startsAt: "2026-12-12T15:30:00-05:00", timeNote: "Sat, Dec 12 · 3:30–5:00 PM EST",
    venueName: "Livingston Town Hall", venueAddress: "357 S. Livingston Ave., Livingston, NJ 07039",
    organizer: "Livingston Chinese Association (supported by Livingston Township)",
    posters: ["livingston-nj1.png"],
  },
  { slug: "millburn-nj", city: "Millburn", state: "NJ", lat: 40.7248, lng: -74.3238, timezone: ET, posters: [] },
  {
    slug: "princeton-nj", city: "Princeton", state: "NJ", lat: 40.3502, lng: -74.6597, timezone: ET,
    startsAt: "2026-12-12T13:00:00-05:00", timeNote: "Sat, Dec 12 · 1:00–2:00 PM EST",
    venueName: "Princeton Monument Park", venueAddress: "Route 27 & Nassau Street, Princeton, NJ 08542",
    organizer: "Princeton community organizations", posters: ["princeton-nj1.jpg"],
  },
  {
    slug: "cherry-hill-nj", city: "Cherry Hill", state: "NJ", lat: 39.9037, lng: -74.9938, timezone: ET,
    startsAt: "2026-12-19T17:30:00-05:00", timeNote: "Sat, Dec 19 · 5:30–7:00 PM EST (rain date Sun, Dec 20)",
    venueName: "Marlton Plaza (家和超市广场)", venueAddress: "2005 E Marlton Pike, Cherry Hill, NJ 08003",
    organizer: "Asian American Alliance in South Jersey", posters: ["cherry-hill-nj1.jpg"],
  },
  { slug: "philadelphia", city: "Philadelphia", state: "PA", lat: 39.9526, lng: -75.1652, timezone: ET, posters: [] },
  {
    slug: "washington-dc", city: "Washington", state: "DC", lat: 38.8893, lng: -77.0502, timezone: ET,
    startsAt: "2026-12-12T13:00:00-05:00", timeNote: "Sat, Dec 12 · 1:00–4:00 PM EST",
    venueName: "Lincoln Memorial", venueAddress: "2 Lincoln Memorial Cir NW, Washington, DC 20002",
    organizer: "大华府地区侨团社区组织 (Greater Washington community organizations)",
    posters: ["dc1.jpg", "dc2.jpg"],
  },

  // Southeast
  { slug: "raleigh-durham", city: "Raleigh", state: "NC", lat: 35.7796, lng: -78.6382, timezone: ET, posters: [] },
  { slug: "cary-nc", city: "Cary", state: "NC", lat: 35.7915, lng: -78.7811, timezone: ET, posters: [] },
  { slug: "charlotte", city: "Charlotte", state: "NC", lat: 35.2271, lng: -80.8431, timezone: ET, posters: [] },
  { slug: "columbia", city: "Columbia", state: "SC", lat: 34.0007, lng: -81.0348, timezone: ET, posters: [] },
  {
    slug: "atlanta", city: "Atlanta", state: "GA", lat: 33.8965, lng: -84.2834, timezone: ET,
    startsAt: "2026-12-12T14:00:00-05:00", timeNote: "Sat, Dec 12 · 2:00–4:00 PM EST",
    venueName: "Asian Square — memorial vigil", venueAddress: "5150 Buford Hwy NE, Doraville, GA 30340",
    organizer: "Atlanta Chinese American community organizations", posters: ["atlanta1.jpg"],
  },
  { slug: "orlando", city: "Orlando", state: "FL", lat: 28.5384, lng: -81.3789, timezone: ET, posters: [] },
  { slug: "tampa", city: "Tampa", state: "FL", lat: 27.9506, lng: -82.4572, timezone: ET, posters: [] },
  { slug: "miami", city: "Miami", state: "FL", lat: 25.7617, lng: -80.1918, timezone: ET, posters: [] },

  // Hawaii
  { slug: "hawaii", city: "Hawaii", state: "HI", lat: 21.3069, lng: -157.8583, timezone: HT, posters: [] },

  // Online
  {
    slug: "online", city: "Online", state: "", lat: null, lng: null, timezone: ET,
    startsAt: "2026-12-10T20:30:00-05:00", venueName: "线上动员大会 · Online mobilization meeting (scan the QR code on the poster)",
    organizer: "United Chinese Americans (UCA)", contact: "info@ucausa.org · 304-362-9935",
    posters: ["online.jpg"],
  },
];

// Upserts lib/rally/seed-data.ts into the rallies table (matched by slug) and replaces
// each seeded rally's posters. Safe to run repeatedly. Usage: npm run db:seed
import { getPool, withTx } from "../lib/rally/db";
import { SEED_RALLIES } from "../lib/rally/seed-data";
import { publicUrl } from "../lib/rally/public-url";

const POSTER_PREFIX = "national-jacky-liang-day-posters/";

async function main() {
  await withTx(async (client) => {
    for (const r of SEED_RALLIES) {
      const { rows } = await client.query<{ id: number }>(
        `insert into rallies (slug, city, state, region_label, lat, lng, timezone, starts_at, time_note,
           venue_name, venue_address, organizer, contact, rsvp_url, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'published')
         on conflict (slug) do update set city = excluded.city, state = excluded.state,
           region_label = excluded.region_label, lat = excluded.lat, lng = excluded.lng,
           timezone = excluded.timezone, starts_at = excluded.starts_at, time_note = excluded.time_note,
           venue_name = excluded.venue_name, venue_address = excluded.venue_address,
           organizer = excluded.organizer, contact = excluded.contact, rsvp_url = excluded.rsvp_url,
           updated_at = now()
         returning id`,
        [r.slug, r.city, r.state, r.regionLabel ?? null, r.lat, r.lng, r.timezone, r.startsAt ?? null,
         r.timeNote ?? null, r.venueName ?? null, r.venueAddress ?? null, r.organizer ?? null,
         r.contact ?? null, r.rsvpUrl ?? null],
      );
      const rallyId = rows[0].id;
      // Replace only the seeded posters; uploaded ones (under submissions/) are kept.
      await client.query(
        `delete from rally_posters where rally_id = $1 and url like $2 and url not like $3`,
        [rallyId, publicUrl(POSTER_PREFIX) + "%", publicUrl(POSTER_PREFIX + "submissions/") + "%"],
      );
      for (const [i, file] of r.posters.entries()) {
        await client.query(`insert into rally_posters (rally_id, url, sort_order) values ($1, $2, $3)`, [
          rallyId, publicUrl(POSTER_PREFIX + file), i,
        ]);
      }
    }
  });
  console.log(`seeded ${SEED_RALLIES.length} rallies`);
  await (await getPool()).end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

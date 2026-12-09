import { afterAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { query } from "@/lib/rally/db";
import { createSubmission, listAllRallies, listPublishedRallies, removePoster, setRallyStatus, upsertRally } from "@/lib/rally/rallies";
import { addAdmin, changePassword, removeAdmin } from "@/lib/rally/admins";
import { deletePublic } from "@/lib/rally/storage";

const live = !!process.env.INSTANCE_CONNECTION_NAME && !!process.env.STAGING_BUCKET && !process.env.SKIP_GCS;
const city = `Testville-${randomUUID().slice(0, 6)}`;

describe.skipIf(!live)("rallies admin", () => {
  afterAll(async () => {
    const posters = await query<{ url: string | null }>(
      "select p.url from rally_posters p join rallies r on r.id = p.rally_id where r.city = $1", [city],
    );
    for (const p of posters) if (p.url) await deletePublic(p.url.split("/objects.ucausa.org/")[1]);
    await query("delete from rallies where city = $1", [city]);
    await query("delete from admins where email like 'test-%@example.com'");
  });

  it("publishing a submission publishes its staged poster under submissions/", async () => {
    const { rallyId, posterUpload } = await createSubmission(
      {
        city, state: "NY", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
        venueAddress: "1 Main St", organizerContact: "a@b.c", rsvpUrl: null, hasPoster: true, posterType: "image/png",
      },
      "iphash",
    );
    // 1x1 PNG
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    expect((await fetch(posterUpload!.url, { method: "PUT", headers: posterUpload!.headers, body: png })).status).toBe(200);

    expect((await listPublishedRallies()).some((r) => r.id === rallyId)).toBe(false);
    await setRallyStatus(rallyId, "published");
    const rally = (await listPublishedRallies()).find((r) => r.id === rallyId)!;
    expect(rally.posters).toHaveLength(1);
    expect(rally.posters[0].url).toMatch(/\/objects\.ucausa\.org\/national-jacky-liang-day-posters\/submissions\/[0-9a-f-]+\.png$/);
    expect((await fetch(rally.posters[0].url!)).status).toBe(200);
  });

  it("shows admins a signed preview of a submitted poster before it is published", async () => {
    const { rallyId, posterUpload } = await createSubmission(
      {
        city, state: "NY", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
        venueAddress: "1 Main St", organizerContact: "a@b.c", rsvpUrl: null, hasPoster: true, posterType: "image/png",
      },
      "iphash",
    );
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
    await fetch(posterUpload!.url, { method: "PUT", headers: posterUpload!.headers, body: png });
    const poster = (await listAllRallies()).find((r) => r.id === rallyId)!.posters[0];
    expect(poster.url).toBeNull();
    expect(poster.previewUrl).toMatch(/^https:\/\/storage\.googleapis\.com\/ucausa-rally-staging\//);
    expect((await fetch(poster.previewUrl!)).status).toBe(200);
  });

  it("publishes a submission even when its poster never finished uploading, dropping the missing poster", async () => {
    const { rallyId } = await createSubmission(
      {
        city, state: "NY", startsAtLocal: "2026-12-12T13:00", timezone: "America/New_York",
        venueAddress: "1 Main St", organizerContact: "a@b.c", rsvpUrl: null, hasPoster: true, posterType: "image/png",
      },
      "iphash",
    ); // the organizer's poster PUT failed
    await setRallyStatus(rallyId, "published");
    const rally = (await listPublishedRallies()).find((r) => r.id === rallyId)!;
    expect(rally).toBeDefined();
    expect(rally.posters).toHaveLength(0);
    expect((await listAllRallies()).find((r) => r.id === rallyId)!.posters).toHaveLength(0);
  });

  it("edits a rally and removes a poster", async () => {
    const id = await upsertRally({
      city, state: "NY", regionLabel: null, lat: 42.65, lng: -73.75, startsAtLocal: "2026-12-12T14:00",
      timezone: "America/New_York", timeNote: null, venueName: "Plaza", venueAddress: "2 Main St",
      organizer: "Org", contact: "x", rsvpUrl: null, status: "hidden",
    });
    const id2 = await upsertRally({
      id, city, state: "NY", regionLabel: null, lat: 42.65, lng: -73.75, startsAtLocal: "2026-12-12T15:00",
      timezone: "America/New_York", timeNote: null, venueName: "Plaza 2", venueAddress: "2 Main St",
      organizer: "Org", contact: "x", rsvpUrl: null, status: "hidden",
    });
    expect(id2).toBe(id);
    const rally = (await listAllRallies()).find((r) => r.id === id)!;
    expect(rally.venueName).toBe("Plaza 2");
    expect(rally.startsAt).toBe("2026-12-12T20:00:00.000Z");

    const [p] = await query<{ id: number }>("insert into rally_posters (rally_id, url) values ($1, 'https://example.org/x.jpg') returning id", [id]);
    await removePoster(p.id);
    expect((await listAllRallies()).find((r) => r.id === id)!.posters).toHaveLength(0);
  });
});

describe.skipIf(!live)("admins", () => {
  it("won't let an admin remove themselves", async () => {
    const { id } = await addAdmin(`test-${randomUUID()}@example.com`, "T");
    await expect(removeAdmin(id, id)).rejects.toThrow();
  });

  it("changes a password only with the right current password", async () => {
    const { id, tempPassword } = await addAdmin(`test-${randomUUID()}@example.com`, "T");
    await expect(changePassword(id, "wrong-password", "a-new-password-123")).rejects.toThrow();
    await expect(changePassword(id, tempPassword, "short")).rejects.toThrow();
    await changePassword(id, tempPassword, "a-new-password-123");
  });
});

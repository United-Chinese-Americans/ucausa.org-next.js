# National Jacky Liang Day — coordinator guide

This guide is for the UCA coordinators who run the rally pages on ucausa.org.

## The pages

| Page | What it's for |
|---|---|
| **ucausa.org/national-rally** | Rally map, city list with posters, the nationwide sign-up button, and a form organizers use to submit a new city |
| **ucausa.org/national-rally-gallery-wall** | People upload rally photos from their phones; approved photos appear here |
| **ucausa.org/admin** | Coordinator login: approve photos, edit rallies, manage admin accounts |

## Logging in

1. Go to **ucausa.org/admin** and sign in with your email and the temporary password you were sent.
2. Open the **Admins** tab and use **Change my password** right away. Passwords need at least 10 characters.
3. If you forget your password, ask another admin to remove you and add you again. That gives you a new temporary password.

## Approving photos (rally day)

New uploads never appear publicly until an admin approves them.

1. Open **Photos → Pending**. The pink number shows how many photos are waiting. The list refreshes every 30 seconds.
2. Tap a photo to see it full size.
3. Tap **Approve** to publish it to the photo wall right away, or **Reject** to delete it.
4. To handle many photos at once, tick their boxes (or **Select all**) and use the **Approve** / **Reject** buttons at the top.

If two coordinators approve the same photo at the same moment, nothing breaks.

**Reject** anything off-topic, blurry, or inappropriate, and anything showing a child's face up close.

## Taking a photo down

People can ask for a photo to be removed by emailing info@ucausa.org; the upload form tells them so.

1. Open **Photos → Approved**.
2. Find the photo (they show newest first) and tap **Take down**. It disappears from the wall and its file is deleted.

## Rallies and posters

Open **Rallies**.

- **Pending** rallies were sent in by organizers through the form on /national-rally. Check the details (the organizer's contact is shown under the city), then tap **Publish**. Any poster they attached goes live at the same time.
- **Edit** opens a form with every field:
  - **Date & time** is the local time at the rally. Pick the right **time zone**.
  - **Time text** is optional. When you fill it in, it is shown instead of the time, for example "Sat, Dec 12 · 2:00–4:00 PM EST" or "see posters for time". Leave it empty to show the date and time above.
  - **Venue address** becomes a Google Maps link on the page.
  - **Latitude / Longitude** place the dot on the map. Leave them blank and the site looks them up from the venue address (or the city) when you save; rallies sent in through the form get looked up the same way. To place a dot exactly, copy the numbers from Google Maps: right-click the spot and click the numbers.
  - **State** can be a US state or a Canadian province ("ON", "Ontario", or just "Canada"). Alaska and Canadian rallies show on the map too.
  - **Region group**: rallies with the same group (for example "Bay Area") share one marker on the map. "Bay Area" cities also appear in the zoomed Bay Area box.
- **Posters**: in the edit form, use **Upload poster…** for a JPG, PNG or WEBP file. Or paste a link to an image that's already online and tap **Add link**. The first poster is shown first. **Remove** takes a poster off the page.
- **Hide** takes a rally off the public page without deleting it. **Delete** removes it permanently.

Cities that don't have a poster yet show "Details coming soon / 详情即将公布" and "Poster coming soon" on the map.

## Adding another admin

**Admins → Add an admin.** The new person's temporary password is shown **once**; send it to them privately (not in a group chat). Any admin can remove other admins, but not themselves.

## Where things are stored

- **Photos:** approved photos are in `objects.ucausa.org/national-rally-photos/<date>/`. Photos waiting for review are in a private bucket, `ucausa-rally-staging`, which the public cannot read. Files there are deleted automatically after 30 days.
- **Uploaded posters:** these are in `objects.ucausa.org/national-jacky-liang-day-posters/submissions/`. The original posters stay in the same folder they were already in.
- **Rally details, photo captions and admin accounts:** these are in the Cloud SQL database `ucausa-db`, in Google Cloud project `silken-facet-484302-s2`.

## For developers

Setup, environment variables, scripts and deployment are described in the README under **National rally**.

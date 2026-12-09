# National Jacky Liang Day — Rally Directory, Photo Wall & Admin

Date: 2026-12-08 · Rally day: **Saturday 2026-12-12** (hard deadline: everything live by the morning of 12/12)

## Intent

UCA is organizing simultaneous "National Jacky Liang Day" rallies (全美梁杰财纪念日同步集会) in 40+ US cities on 12/12.
The site needs:

1. A place where people can find their local rally — city, time, venue, contact, official poster — before 12/12.
2. A live photo wall where attendees upload pictures from their phones *at* the rallies, shown publicly only after
   a coordinator approves them.
3. A small admin area for a few coordinators to moderate photos and manage rally listings.

Success = on 12/12 an attendee scans/opens the link on a phone, uploads photos in under a minute over cellular, and a
coordinator approves them minutes later from their own phone; before 12/12, people find their city on the map and
download the poster.

## Goals

- `/national-rally`: poster-styled US map + rally directory + organizer submission form.
- `/national-rally-gallery-wall`: photo upload flow + approved-photo gallery.
- `/admin` (login), `/admin/photos`, `/admin/rallies`, `/admin/admins`.
- Nav link + homepage entry point to `/national-rally`.
- Handover guide (`docs/national-rally-handover.md`).

## Non-goals

- Google / OAuth sign-in (possible later).
- CAPTCHA (Turnstile possible later; honeypot + rate limit now).
- Editing/cropping photos, comments, likes, user accounts for the public.
- Moving the existing about-page map; it stays as is.

## Anti-goals (failure even if it "works")

- Any unapproved photo or rally becoming publicly visible.
- The bucket becoming publicly writable, or service-account keys committed to the repo.
- Upload that fails or stalls on a phone on cellular data (large originals, HEIC that never converts).
- A map that looks unlike the poster (`public/assets/jacky_liang_day.png`).

## Constraints (facts about the project)

- Next.js **16.3** App Router (read `node_modules/next/dist/docs/` before writing code — APIs differ from older Next),
  React 19, CSS Modules (existing pattern), TypeScript. **Not** GitHub Pages: deployed to **Cloud Run** service
  `ucausa-web`, region `us-central1`, project `silken-facet-484302-s2`, `output: "standalone"`, `Dockerfile` in repo.
  Runtime service account: `985949512794-compute@developer.gserviceaccount.com`.
- Server code (route handlers / server actions) runs in the same app — no separate Worker/Function needed.
- Bucket `objects.ucausa.org` (location US), publicly readable via
  `https://storage.googleapis.com/objects.ucausa.org/...` (pattern already used across the site).
- Existing posters: `gs://objects.ucausa.org/national-jacky-liang-day-posters/` — 21 files, e.g. `atlanta1.jpg`,
  `austin1.jpg`, `austin2.jpg`, `bay-area.jpg`, `chicago1..3.jpg`, `cherry-hill-nj1.jpg`, `livingston-nj1.png`,
  `princeton-nj1.jpg`, `dc1/2.jpg`, `houston1.png`, `houston2.jpg`, `iowa-city1/2.jpg`, `losangeles1.jpg`,
  `online.jpg`, `cover.png`. More arrive over the coming days. A city can have several posters.
- Cloud SQL Admin API is not yet enabled; the user approved enabling it and creating an instance (~$10–15/mo OK).
- The phone UI must work in Chinese and English contexts; site copy is currently English with Chinese where natural.
  Rally pages: bilingual labels (Chinese first, as in the reference screenshot "集会和声援活动").

## Approaches considered

**Admin auth**
- A. Own accounts in Cloud SQL, email + password (bcrypt), signed httpOnly session cookie. **Chosen** (by Claude;
  user supplied emails, left mechanism to Claude): no external console setup, ready by Saturday, per-person audit.
- B. Google sign-in with email allowlist — nicer (no passwords) but needs OAuth client + consent screen setup; deferred.

**Data**
- Cloud SQL **PostgreSQL** (user's choice of Cloud SQL), smallest shared-core tier, one database `ucausa`. Images only
  in GCS (user requirement); metadata in Postgres. Firestore/Supabase rejected — user chose Cloud SQL.

**Upload path**
- Browser → our API (validate, rate-limit, create DB rows as `pending`, return V4 signed PUT URLs) → browser PUTs the
  compressed file directly to GCS → browser calls `complete`. Chosen over proxying bytes through Cloud Run (32 MB
  request cap, slower, costs CPU). Requires a bucket CORS rule allowing `PUT` from `https://ucausa.org`,
  `https://www.ucausa.org`, the Cloud Run URL, and `http://localhost:3000`.

## Design

### Storage layout (GCS)

- **Pending uploads never touch the public bucket** (Claude's call, to honor the first anti-goal). A new *private*
  bucket `ucausa-rally-staging` (us-central1, uniform access, no public principals, 30-day lifecycle delete) holds
  pending photos at `photos/<uuid>.jpg` and pending posters at `posters/<uuid>.<ext>`. Browsers upload there via
  signed PUT URLs; admins preview via short-lived signed GET URLs.
- On **approve**, the server copies the object to the public bucket and deletes the staging copy:
  photos → `objects.ucausa.org/national-rally-photos/<yyyy-mm-dd>/<uuid>.jpg` (the user-required location);
  posters → `objects.ucausa.org/national-jacky-liang-day-posters/submissions/<uuid>.<ext>`.
  On **reject**, the staging object is deleted. Un-approving a published photo deletes the public object.
- CORS for browser PUTs is set on the staging bucket; the public bucket's settings are untouched.
- Existing posters referenced by URL; nothing moved.

### Database schema (Postgres)

```
admins(id, email unique, password_hash, name, created_at, last_login_at)
rallies(id, city, state, region_label (e.g. "Bay Area"), lat, lng,
        starts_at timestamptz null, timezone text (IANA), time_note text null,   -- time_note for "TBA"/free text
        venue_name, venue_address, maps_url (derived if null),
        organizer, contact (email/phone text), rsvp_url,
        status ('pending'|'published'|'hidden'), submitted_by_contact, created_at, updated_at)
rally_posters(id, rally_id fk, url, sort_order)
photos(id, object_path, url, width, height, city, state, rally_id fk null,
       submitter_name default 'Anonymous', caption varchar(200),
       status ('pending'|'approved'|'rejected'), upload_batch_id, ip_hash, consent_at,
       created_at, reviewed_at, reviewed_by fk admins)
rate_limits(key, window_start, count)      -- or equivalent; per-IP-hash counters
```

Migrations: plain SQL files in `db/migrations/`, applied by a small `npm run db:migrate` script. Access with `pg`
over the Cloud SQL Unix socket on Cloud Run (`--add-cloudsql-instances`), and via Cloud SQL Auth Proxy locally.
Secrets (DB password, session secret) in Secret Manager, mounted as env vars on Cloud Run; `.env.local` locally.

### Seed data

All cities on the poster image, with lat/lng: Seattle, Portland, Salt Lake City, Denver, San Francisco, LA, San Diego,
Oakland, Dublin, Fremont, Silicon Valley, Cupertino, San Jose, Dallas, Austin, Houston, Iowa City, Twin Cities,
St. Paul, Madison, Chicago, Grand Rapids, Cleveland, Pittsburgh, Albany, Boston, NYC, New Jersey (plus Cherry Hill,
Livingston, Princeton from the poster files), Philly, DC, RDU, Charlotte, Columbia, Atlanta, Orlando, Miami, Memphis,
Columbus, Cincinnati, plus an "Online" entry. Existing poster files attached to their cities by filename
(`bay-area.jpg` → Bay Area cities). Time/venue/contact seeded from what is legible on each existing poster; otherwise
`time_note = "Details coming soon / 详情即将公布"`. The NYC Brooklyn residents' meeting from the reference screenshot is
not a 12/12 rally and is out of scope.

### `/national-rally`

- Hero: title, date 12/12, short bilingual blurb, buttons "Find your city" and "Upload rally photos" (→ gallery wall).
- **Map**: new SVG component styled after the poster — navy background (`#13234a`-ish), states with a rally in
  hot pink (`#e83a7a`-ish), others in light blue (`#7aa7d9`-ish), white state borders, white city dots with labels;
  a Bay Area inset box in the lower-left like the poster. City dots positioned by projecting lat/lng into the same
  coordinate system as the existing `statePaths` (`lib/data/chapters.ts`, viewBox `-68 2 1035 614`); builder
  determines/fits the projection. Exact hex values sampled from the poster image.
  - Hover a dot (desktop): popup near the dot with poster thumbnail(s), city, time, venue.
  - Click/tap: popup pins open (stays until close button/outside click/Esc). On touch devices tap = pin.
  - Cities without posters show popup with details + "Poster coming soon".
  - Clicking a pinned popup's poster opens the lightbox.
- **Directory**: cards in the style of the reference screenshot (date block left, colored location line, title,
  time, address, organizer/contact). Each card: city/state, date + time + timezone abbreviation, venue as Google Maps
  link (`https://www.google.com/maps/search/?api=1&query=<address>`), organizer contact and/or RSVP link, poster
  thumbnails → lightbox with **Download** button. Filter by state/city (select + text search). Sorted by state then city.
- **Submit a New City Rally** form (bottom): City, State, Date/Time + timezone, Venue address, Organizer contact,
  RSVP URL, poster upload (optional, signed URL flow) + `mailto:info@ucausa.org` fallback. Creates `pending` rally;
  visible only after admin publishes.
- Data rendered server-side from Postgres with short revalidation (≈60 s) so admin edits appear quickly.

### `/national-rally-gallery-wall`

- Big "Upload Photos / 上传照片" button at top (mobile-first), opening the upload panel.
- Upload form: photos (1–9 per batch; spec says 5–9 — builder: allow 1–9, recommend up to 9), city/state (required;
  select from rally list + "Other" free text), name (optional → "Anonymous"), caption (≤200 chars).
  Accept `image/*` (JPG/PNG/WEBP/HEIC). Client compresses via canvas to max 1920px, JPEG q≈0.8. HEIC: iOS Safari
  converts to JPEG on pick; if the browser can't decode a file, show a per-file error rather than failing the batch.
  **Required consent checkbox** (user-approved): "I took these photos and agree UCA may display them publicly /
  我同意美国华人联盟公开展示这些照片", with a line below: "To request removal of a photo, email info@ucausa.org /
  如需删除照片，请发邮件至 info@ucausa.org". The server rejects batches without consent; `photos.consent_at`
  timestamp stored. Handover guide documents takedown = delete in `/admin/photos`.
  Per-file progress bars (XHR upload progress). Success state: "Thank you! Your photos have been submitted and will
  appear once approved. / 感谢！照片审核通过后将显示。"
- Gallery: approved photos, newest first, CSS-columns masonry, `loading="lazy"`, paginated/infinite "Load more",
  filter by city/state, lightbox with city, name, caption, prev/next, swipe on mobile.
- Polls for new approved photos every ~60 s on the day (or "N new photos" button).
- Abuse controls: honeypot field, per-IP limits (e.g. 5 batches / 10 min, 60 photos / day), server checks
  content-type and size (≤ 5 MB post-compression) in the signed URL conditions.

### Admin

- `/admin` login (email + password). Sessions: signed httpOnly secure cookie, 7-day expiry. All `/admin/*` pages and
  admin APIs check the session server-side. Login attempt rate-limited.
- Initial admins: info@ucausa.org, xiangningliu8@gmail.com, zhaoziming0810@gmail.com, anson114514@gmail.com.
  Created by `npm run admin:create -- <email>` which prints a random temporary password; admins can change their
  password. `/admin/admins` lets any admin add/remove admins (can't remove yourself).
- `/admin/photos`: tabs Pending / Approved / Rejected; grid with city, name, caption, time; one-click Approve /
  Reject per photo, multi-select + bulk Approve/Reject; Approved photos can be un-approved (hidden) or deleted.
  Mobile-usable (coordinators will moderate from phones on the day). Pending count badge.
- `/admin/rallies`: list all rallies with status; create/edit/hide/publish; add posters by upload or by URL;
  review pending organizer submissions.

### Entry points

- Header nav: new top-level item "12/12 RALLY" (or similar) → `/national-rally`, with dropdown "Rally Map & Posters",
  "Photo Wall".
- Homepage: the existing HeroPopup/HomeHero work in progress (uncommitted) shows `jacky_liang_day.png`; make it link
  to `/national-rally`.

### Infrastructure tasks

Run by Claude with the local `gcloud` login (`info@ucausa.org`, project `silken-facet-484302-s2`). If any step is
refused for lack of permission, stop and hand the user the exact command to run, instead of working around it.

1. Enable `sqladmin.googleapis.com`, `secretmanager.googleapis.com`.
2. Create Cloud SQL Postgres instance (smallest shared-core, `us-central1`), DB `ucausa`, app user.
3. Grant runtime SA `roles/cloudsql.client` and `roles/secretmanager.secretAccessor`. Signing V4 URLs without a key file requires the SA to
   have `roles/iam.serviceAccountTokenCreator` on itself (signBlob).
4. Create the private staging bucket with CORS (PUT/GET/HEAD from site origins). Grant the runtime SA object admin
   on it and object create/delete on `objects.ucausa.org`. Do not change the public bucket's access settings.
5. Redeploy `ucausa-web` with `--add-cloudsql-instances` and secret env vars. README updated.

## Left to the builder

- Exact map projection math and label placement; exact visual polish within the poster's palette.
- Library choices (e.g. `pg`, `@google-cloud/storage`, `bcryptjs`, a cookie-signing approach compatible with Next 16).
- Rate-limit numbers, pagination size, revalidation intervals.
- Whether gallery polling uses polling or a button.
- Test strategy: unit tests for pure logic (projection, validation, rate limiting, auth), plus a manual end-to-end
  run on a phone-sized viewport against the real bucket before Saturday.

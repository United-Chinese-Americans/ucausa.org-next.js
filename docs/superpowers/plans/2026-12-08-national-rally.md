# National Jacky Liang Day Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `/national-rally` (poster-styled map + rally directory + organizer form), `/national-rally-gallery-wall` (moderated phone photo uploads + gallery) and `/admin` (photo/rally/admin management) before Saturday 2026-12-12.

**Architecture:** Everything lives in the existing Next.js 16 app on Cloud Run. Metadata in Cloud SQL Postgres (via `@google-cloud/cloud-sql-connector` + `pg`); images upload straight from the browser to a private staging bucket using V4 signed PUT URLs, and are copied to the public `objects.ucausa.org` bucket on approval. Admin auth is email + bcrypt password with an HMAC-signed httpOnly cookie.

**Tech Stack:** Next.js 16.3 App Router, React 19, TypeScript, CSS Modules, `pg`, `@google-cloud/cloud-sql-connector`, `@google-cloud/storage`, `bcryptjs`, `vitest`, `tsx` (scripts), `d3-geo` (projection only).

**Spec:** `docs/superpowers/specs/2026-12-08-national-rally-design.md`

## Global Constraints

- Read the relevant guide in `node_modules/next/dist/docs/` before writing Next code. In Next 16, middleware is named **`proxy.ts`** (export `proxy`), `cookies()` is async (`await cookies()`), route handlers are `app/**/route.ts`.
- `cacheComponents` is NOT enabled. Every page/route that touches the DB declares `export const dynamic = "force-dynamic"`, because the Cloud Build `npm run build` has no database access.
- GCP project `silken-facet-484302-s2`, region `us-central1`, Cloud Run service `ucausa-web`, runtime SA `985949512794-compute@developer.gserviceaccount.com`.
- Public bucket `objects.ucausa.org`; public URL prefix `https://storage.googleapis.com/objects.ucausa.org/`. Its access settings must not be changed.
- Approved photos go to `national-rally-photos/<yyyy-mm-dd>/<uuid>.jpg`; approved submitted posters go to `national-jacky-liang-day-posters/submissions/<uuid>.<ext>`; existing posters are `national-jacky-liang-day-posters/<file>`.
- Private staging bucket `ucausa-rally-staging`: `photos/<uuid>.jpg`, `posters/<uuid>.<ext>`.
- Nothing pending is ever readable by the public: no public URL for staging objects, admin previews use signed GET URLs (15 min).
- Initial admins: `info@ucausa.org`, `xiangningliu8@gmail.com`, `zhaoziming0810@gmail.com`, `anson114514@gmail.com`.
- Copy is bilingual, Chinese first where the reference screenshot does so. Exact consent copy:
  `I took these photos and agree UCA may display them publicly / 我同意美国华人联盟公开展示这些照片` and
  `To request removal of a photo, email info@ucausa.org / 如需删除照片，请发邮件至 info@ucausa.org`.
  Success copy: `Thank you! Your photos have been submitted and will appear once approved. / 感谢！照片审核通过后将显示。`
  Missing details copy: `Details coming soon / 详情即将公布`.
- Batch size 1–9 photos; client resize to max 1920px, JPEG quality 0.8; server signs with content-type `image/jpeg` and rejects > 5 MB. Caption ≤ 200 chars; empty name → `Anonymous`.
- Map palette sampled from `public/assets/jacky_liang_day.png`: background navy, rally states hot pink, other states light blue, white borders/dots/labels. Sample exact hex with a color picker before styling.
- Secrets never committed. `.env*` is already gitignored. Do not commit the user's pre-existing uncommitted files except where Task 13 says so.
- Work on branch `national-rally` (create from `main` at the start of Task 1).

## Review Focus

1. **iPhone HEIC / huge originals** — a 12 MB HEIC picked on iOS Safari must arrive as a ≤ 5 MB JPEG; a file the browser can't decode shows a per-file error and the rest of the batch still uploads. (Task 8 test: `compressImage` rejects an undecodable blob with `UnsupportedImageError`; manual check on a real iPhone in Task 14.)
2. **Upload abandoned midway** (signal drops after PUT, before `complete`) — rows stay `pending` with no staging object; the admin grid must not show broken tiles. (Task 7 test: `completeBatch` only marks photos whose staging object exists; Task 9 lists only `uploaded = true` photos.)
3. **Admin double-click / two coordinators approving the same photo** — approve must be idempotent, no duplicate copy errors, no 500. (Task 9 test: approving an already-approved id is a no-op returning success.)
4. **Timezones** — a rally at 2pm in Seattle shows "2:00 PM PST", not the viewer's local time. (Task 11 test: `formatRallyTime` with `America/Los_Angeles`.)
5. **Expired/forged admin cookie** — tampered or expired sessions are treated as logged out on every admin API, not only pages. (Task 4 tests on `verifySession`; Task 9/12 routes all call `requireAdmin()`.)

---

## File Structure

```
db/migrations/001_init.sql          schema
scripts/migrate.ts                  applies migrations in order (tracks in schema_migrations)
scripts/seed-rallies.ts             upserts lib/rally/seed-data.ts
scripts/create-admin.ts             creates admin, prints temp password
lib/rally/db.ts                     pg Pool (connector on Cloud Run + locally), query helper
lib/rally/types.ts                  Rally, Poster, Photo, Admin types
lib/rally/seed-data.ts              cities, lat/lng, posters, known details
lib/rally/auth.ts                   password hashing, session sign/verify, requireAdmin()
lib/rally/storage.ts                signed URLs, publish (copy), delete
lib/rally/validate.ts               request validation for uploads & submissions
lib/rally/ratelimit.ts              per-key DB counters
lib/rally/photos.ts                 photo repository (create batch, complete, list, approve, reject)
lib/rally/rallies.ts                rally repository (list published, create, update, posters)
lib/rally/format.ts                 formatRallyTime, mapsUrl
lib/rally/projection.ts             lat/lng → map viewBox coordinates
lib/rally/compress.ts               client image resize (browser only)
proxy.ts                            redirect /admin/* without cookie → /admin
app/api/rally/photos/route.ts       GET approved photos (public)
app/api/rally/photos/init/route.ts  POST create batch, return signed PUT URLs
app/api/rally/photos/complete/route.ts POST mark uploaded
app/api/rally/submit/route.ts       POST organizer submission (+ init poster upload)
app/api/admin/login/route.ts        POST login / DELETE logout
app/api/admin/photos/route.ts       GET list by status, POST {action, ids}
app/api/admin/rallies/route.ts      GET/POST/PATCH rallies & posters
app/api/admin/admins/route.ts       GET/POST/DELETE admins, PATCH own password
app/national-rally/page.tsx (+ RallyMap.tsx, RallyDirectory.tsx, SubmitRallyForm.tsx, PosterLightbox.tsx, *.module.css)
app/national-rally-gallery-wall/page.tsx (+ UploadPanel.tsx, Gallery.tsx, PhotoLightbox.tsx, *.module.css)
app/admin/page.tsx (login), app/admin/photos/page.tsx, app/admin/rallies/page.tsx, app/admin/admins/page.tsx, app/admin/AdminNav.tsx, Admin.module.css
tests/rally/*.test.ts               vitest unit tests
docs/national-rally-handover.md
```

---

### Task 1: Google Cloud infrastructure

**Files:**
- Create: `.env.local` (not committed), `docs/national-rally-infra.md` (commands actually run, committed)

**Interfaces:**
- Produces env vars: `INSTANCE_CONNECTION_NAME=silken-facet-484302-s2:us-central1:ucausa-db`, `DB_NAME=ucausa`, `DB_USER=ucausa_app`, `DB_PASSWORD`, `SESSION_SECRET` (64 random hex), `STAGING_BUCKET=ucausa-rally-staging`, `PUBLIC_BUCKET=objects.ucausa.org`, `IP_HASH_SALT`.

- [ ] **Step 1:** `git checkout -b national-rally`
- [ ] **Step 2:** Enable APIs: `gcloud services enable sqladmin.googleapis.com secretmanager.googleapis.com iamcredentials.googleapis.com`. Expected: "Operation finished successfully".
- [ ] **Step 3:** Create instance: `gcloud sql instances create ucausa-db --database-version=POSTGRES_16 --edition=ENTERPRISE --tier=db-f1-micro --region=us-central1 --storage-size=10 --backup`. Then `gcloud sql databases create ucausa --instance=ucausa-db` and `gcloud sql users create ucausa_app --instance=ucausa-db --password=<generated>`. Verify: `gcloud sql instances describe ucausa-db --format="value(state)"` → `RUNNABLE`.
- [ ] **Step 4:** Staging bucket: `gcloud storage buckets create gs://ucausa-rally-staging --location=us-central1 --uniform-bucket-level-access --public-access-prevention`. Apply lifecycle (delete age 30) and CORS JSON allowing `PUT,GET,HEAD`, headers `Content-Type`, origins `https://ucausa.org`, `https://www.ucausa.org`, the Cloud Run URL (`gcloud run services describe ucausa-web --format="value(status.url)"`), `http://localhost:3000`.
- [ ] **Step 5:** IAM for runtime SA: `roles/cloudsql.client` and `roles/secretmanager.secretAccessor` on project; `roles/storage.objectAdmin` on both buckets; `roles/iam.serviceAccountTokenCreator` on the SA itself. Also grant `info@ucausa.org` `roles/iam.serviceAccountTokenCreator` on the SA (for local signing via impersonation).
- [ ] **Step 6:** Secrets: create `rally-db-password`, `rally-session-secret`, `rally-ip-salt` in Secret Manager. Write `.env.local` with all env vars.
- [ ] **Step 7:** Local credentials: `gcloud auth application-default login --impersonate-service-account=985949512794-compute@developer.gserviceaccount.com`. Verify: `gcloud storage cp` of a test file to `gs://ucausa-rally-staging/` and `curl` of its public URL returns 401/403 (proves staging is private); delete it.
- [ ] **Step 8:** If any command is refused for permissions: stop, record the exact command in `docs/national-rally-infra.md`, ask the user to run it.
- [ ] **Step 9:** Commit `docs/national-rally-infra.md`: `chore: document national rally GCP setup`.

### Task 2: Test tooling, DB layer, schema

**Files:**
- Modify: `package.json` (deps + scripts `test`, `db:migrate`, `db:seed`, `admin:create`)
- Create: `vitest.config.ts`, `db/migrations/001_init.sql`, `scripts/migrate.ts`, `lib/rally/db.ts`, `lib/rally/types.ts`, `tests/rally/db.test.ts`

**Interfaces:**
- Produces: `getPool(): Promise<Pool>`; `query<T>(sql: string, params?: unknown[]): Promise<T[]>`; `withTx<T>(fn: (c: PoolClient) => Promise<T>): Promise<T>`; types `Rally`, `Poster`, `Photo`, `PhotoStatus = 'pending'|'approved'|'rejected'`, `RallyStatus = 'pending'|'published'|'hidden'`, `Admin`.

- [ ] **Step 1:** `npm i pg @google-cloud/cloud-sql-connector @google-cloud/storage bcryptjs d3-geo` and `npm i -D vitest tsx @types/pg @types/d3-geo dotenv`. Scripts run with `tsx --env-file=.env.local`.
- [ ] **Step 2:** Write `001_init.sql` per spec schema plus: `photos.uploaded boolean not null default false`, `photos.staging_path text`, `rally_posters.staging_path text null`, `rallies.slug text unique`, indexes on `photos(status, created_at desc)` and `photos(city)`; `rate_limits(key text, window_start timestamptz, count int, primary key(key, window_start))`; `schema_migrations(name text primary key)`. Check constraints on status columns and `char_length(caption) <= 200`.
- [ ] **Step 3:** Write failing test `tests/rally/db.test.ts` → `it("connects and sees migrated tables")`: `query("select to_regclass('public.photos') as t")` returns `[{ t: "photos" }]`. Skip suite when `INSTANCE_CONNECTION_NAME` unset.
- [ ] **Step 4:** Run `npm test -- db` → FAIL (no module).
- [ ] **Step 5:** Implement `lib/rally/db.ts`: singleton Pool from `Connector.getOptions({ instanceConnectionName, ipType: 'PUBLIC' })`, `max: 5`. Implement `scripts/migrate.ts` (applies unapplied files in name order inside a tx).
- [ ] **Step 6:** `npm run db:migrate` then `npm test -- db` → PASS.
- [ ] **Step 7:** Commit `feat: add rally database layer and schema`.

### Task 3: Seed rallies from the poster

**Files:**
- Create: `lib/rally/seed-data.ts`, `scripts/seed-rallies.ts`, `tests/rally/seed-data.test.ts`

**Interfaces:**
- Produces: `SEED_RALLIES: SeedRally[]` where `SeedRally = { slug; city; state; regionLabel?; lat; lng; timezone; startsAt?: string /* ISO with offset */; timeNote?; venueName?; venueAddress?; organizer?; contact?; rsvpUrl?; posters: string[] /* filenames under national-jacky-liang-day-posters/ */ }`.

- [ ] **Step 1:** Write failing tests: every city on the poster image is present (list in spec "Seed data"); slugs unique; each `timezone` is a valid IANA zone (`Intl.DateTimeFormat(undefined,{timeZone})` doesn't throw); every poster filename exists in `gcloud storage ls gs://objects.ucausa.org/national-jacky-liang-day-posters/` (snapshot the list into the test); every existing poster except `cover.png` is assigned to at least one rally; Bay Area cities (Oakland, Dublin, Fremont, Silicon Valley, Cupertino, San Jose, San Francisco) have `regionLabel: "Bay Area"` and include `bay-area.jpg`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Download each poster (`gcloud storage cp` into the scratchpad), read it, and fill in date/time/venue/organizer/contact where legible; otherwise leave `timeNote` unset (UI shows the "Details coming soon" copy). Add "Online" with `state: ""`, lat/lng null-safe (excluded from map, shown in directory). Write `scripts/seed-rallies.ts`: upsert by slug with `status='published'`, replace posters for that rally. Re-running must not duplicate.
- [ ] **Step 4:** Run tests → PASS; `npm run db:seed` twice; `select count(*) from rallies` equals `SEED_RALLIES.length`.
- [ ] **Step 5:** Commit `feat: seed national rally cities and posters`.

### Task 4: Admin auth

**Files:**
- Create: `lib/rally/auth.ts`, `scripts/create-admin.ts`, `app/api/admin/login/route.ts`, `proxy.ts`, `tests/rally/auth.test.ts`

**Interfaces:**
- Produces: `hashPassword(pw: string): Promise<string>`; `verifyPassword(pw: string, hash: string): Promise<boolean>`; `signSession(adminId: number, now?: number): string`; `verifySession(token: string | undefined, now?: number): { adminId: number } | null`; `requireAdmin(): Promise<Admin>` (reads cookie `uca_admin`, throws `UnauthorizedError`); `adminRoute(handler)` wrapper turning `UnauthorizedError` into 401 JSON. `SESSION_TTL_MS = 7 * 24 * 3600 * 1000`.

- [ ] **Step 1:** Failing tests: round-trip `verifySession(signSession(5))` → `{adminId:5}`; tampered payload → null; tampered signature → null; `now` past TTL → null; `undefined` → null; `verifyPassword` true/false.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement: token = `base64url(JSON{a,exp}) + "." + base64url(HMAC-SHA256)` with `SESSION_SECRET`, compare with `timingSafeEqual`. bcryptjs cost 10. Login route: POST `{email,password}` (email lowercased/trimmed), rate-limit 10/15 min per IP+email (Task 6 `hit`), on success set cookie `httpOnly; secure (prod); sameSite=lax; path=/; maxAge 7d`, update `last_login_at`; DELETE clears cookie. `proxy.ts` matcher `/admin/:path+` → redirect to `/admin` when cookie absent (optimistic only).
- [ ] **Step 4:** `scripts/create-admin.ts <email> [name]` prints a 12-char random password; creates or resets.
- [ ] **Step 5:** Tests → PASS. Create the four initial admins; store printed passwords for the user (report them in the final hand-off message, never commit them).
- [ ] **Step 6:** Commit `feat: add admin authentication`.

(Task 4 depends on Task 6's `hit`; implement Task 6 first if executing in order strictly — Task 6 has no dependencies.)

### Task 5: Storage helpers

**Files:**
- Create: `lib/rally/storage.ts`, `tests/rally/storage.test.ts`

**Interfaces:**
- Produces: `signUpload(path: string, contentType: string): Promise<string>` (PUT, 15 min, staging bucket, `extensionHeaders`/content-type bound); `signRead(path: string): Promise<string>` (GET, 15 min, staging); `stagingExists(path: string): Promise<boolean>`; `publish(stagingPath: string, publicPath: string): Promise<string>` (copy to public bucket with `cacheControl: public, max-age=31536000`, delete staging, return public URL; if staging missing but public exists, return public URL — idempotent); `deletePublic(publicPath: string): Promise<void>`; `deleteStaging(path)`; `publicUrl(path: string): string`.

- [ ] **Step 1:** Failing test (unit): `publicUrl("national-rally-photos/a b.jpg")` → `https://storage.googleapis.com/objects.ucausa.org/national-rally-photos/a%20b.jpg`. Integration test (skipped without env): `signUpload` → `fetch` PUT a 1×1 JPEG with `Content-Type: image/jpeg` → 200; `stagingExists` true; `publish` to `national-rally-photos/_test/<uuid>.jpg` → public URL GET 200; `deletePublic` → GET 404.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement with `@google-cloud/storage` (`version: 'v4'`). **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: add signed upload and publish helpers`.

### Task 6: Validation and rate limiting

**Files:**
- Create: `lib/rally/validate.ts`, `lib/rally/ratelimit.ts`, `tests/rally/validate.test.ts`, `tests/rally/ratelimit.test.ts`

**Interfaces:**
- Produces: `parsePhotoBatch(body: unknown): { ok: true; value: PhotoBatchInput } | { ok: false; error: string }` where `PhotoBatchInput = { count: number; city: string; state: string; rallyId: number|null; name: string; caption: string; consent: true; honeypot: '' }`; `parseRallySubmission(body: unknown)` → same result shape with `RallySubmissionInput = { city; state; startsAtLocal: string /* yyyy-mm-ddThh:mm */; timezone; venueAddress; organizerContact; rsvpUrl: string|null; hasPoster: boolean; posterType?: 'image/jpeg'|'image/png'|'image/webp' }`; `hashIp(ip: string): string`; `clientIp(req: Request): string` (first `x-forwarded-for` hop); `hit(key: string, limit: number, windowSec: number): Promise<boolean>` (true = allowed).
- Limits: photo batches 5 per 10 min per IP; photos 60/day per IP; submissions 5/hour per IP; login 10/15 min per IP+email.

- [ ] **Step 1:** Failing tests: count 0 and 10 rejected, 1 and 9 accepted; missing city rejected; blank name → `"Anonymous"`; caption 201 chars rejected, 200 accepted; `consent !== true` rejected; non-empty honeypot rejected; rsvpUrl `javascript:alert(1)` rejected, `https://…` accepted; unknown timezone rejected. `hit` (DB, skippable): 3 calls with limit 2 → `[true,true,false]`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (no validation library; small hand-written checks). `hit` uses `insert … on conflict do update set count = count+1 returning count` on a window bucket. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat: add input validation and rate limiting`.

### Task 7: Photo upload API

**Files:**
- Create: `lib/rally/photos.ts`, `app/api/rally/photos/init/route.ts`, `app/api/rally/photos/complete/route.ts`, `app/api/rally/photos/route.ts`, `tests/rally/photos.test.ts`

**Interfaces:**
- Consumes: Task 2 `query/withTx`, Task 5 `signUpload/stagingExists`, Task 6 `parsePhotoBatch/hit/hashIp/clientIp`.
- Produces: `createBatch(input: PhotoBatchInput, ipHash: string): Promise<{ batchId: string; uploads: { photoId: number; url: string }[] }>`; `completeBatch(batchId: string, photoIds: number[]): Promise<number>` (count marked uploaded); `listApproved(opts: { city?: string; before?: string; limit?: number }): Promise<PublicPhoto[]>` with `PublicPhoto = { id; url; width; height; city; state; name; caption; createdAt }`; `listApprovedCities(): Promise<string[]>`.
- HTTP: `POST /api/rally/photos/init` → `{ batchId, uploads }` | 400 `{error}` | 429; `POST /api/rally/photos/complete` `{batchId, photos:[{id,width,height}]}` → `{ok:true}`; `GET /api/rally/photos?city=&before=&limit=` → `{ photos, cities }` (limit default 30, max 60).

- [ ] **Step 1:** Failing tests (DB+storage, skippable): `createBatch` with count 2 returns 2 signed URLs and inserts 2 `pending`, `uploaded=false` rows with `consent_at` set; `completeBatch` after PUTting only one object marks exactly 1 (Review Focus #2); `listApproved` never returns pending rows.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement repository and routes (`dynamic = "force-dynamic"`). **Step 4:** PASS. Manual: `curl -X POST localhost:3000/api/rally/photos/init` with a bad body → 400.
- [ ] **Step 5:** Commit `feat: add photo upload API`.

### Task 8: Gallery wall page

**Files:**
- Create: `lib/rally/compress.ts`, `app/national-rally-gallery-wall/{page.tsx,UploadPanel.tsx,Gallery.tsx,PhotoLightbox.tsx,Gallery.module.css}`, `tests/rally/compress.test.ts`

**Interfaces:**
- Consumes: Task 7 HTTP endpoints; Task 3 rally list (page server component queries published rallies for the city select).
- Produces: `fitWithin(w: number, h: number, max: number): { width: number; height: number }`; `compressImage(file: Blob, max = 1920, quality = 0.8): Promise<{ blob: Blob; width: number; height: number }>` throws `UnsupportedImageError`.

- [ ] **Step 1:** Failing tests: `fitWithin(4032,3024,1920)` → `{1920,1440}`; `fitWithin(800,600,1920)` → `{800,600}`; `fitWithin(3024,4032,1920)` → `{1440,1920}`; `compressImage(new Blob(["nope"]))` rejects `UnsupportedImageError` (vitest `environment: 'jsdom'` with `createImageBitmap` stubbed to throw).
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement `compress.ts` with `createImageBitmap(file, { imageOrientation: 'from-image' })` → canvas → `toBlob('image/jpeg', q)`. **Step 4:** PASS.
- [ ] **Step 5:** Build UI: hero with big "Upload Photos / 上传照片" button; `UploadPanel` (file input `accept="image/*" multiple`, city select from rallies + "Other" text, state, name, caption with counter, consent checkbox (exact copy), honeypot hidden field, per-file thumbnails + XHR progress bars, per-file error, success copy); `Gallery` (CSS columns masonry, `loading="lazy"`, city filter chips from `cities`, "Load more" via `before` cursor, refresh every 60 s showing "N new photos" button); `PhotoLightbox` (city, name, caption, prev/next, Esc, swipe). Mobile-first; test at 375px width.
- [ ] **Step 6:** Manual verify: `npm run dev`, upload 3 photos at 375px viewport → success copy; rows `uploaded=true` in DB; gallery still empty (pending).
- [ ] **Step 7:** Commit `feat: add national rally gallery wall`.

### Task 9: Admin photo moderation

**Files:**
- Create: `app/api/admin/photos/route.ts`, `app/admin/page.tsx` (login form), `app/admin/AdminNav.tsx`, `app/admin/photos/page.tsx`, `app/admin/Admin.module.css`
- Modify: `lib/rally/photos.ts` (add moderation functions), `tests/rally/photos.test.ts`

**Interfaces:**
- Consumes: Task 4 `requireAdmin/adminRoute`, Task 5 `signRead/publish/deleteStaging/deletePublic`.
- Produces: `listForAdmin(status: PhotoStatus, limit: number, offset: number): Promise<AdminPhoto[]>` (pending → only `uploaded=true`, with `previewUrl` signed; approved → public URL); `approvePhotos(ids: number[], adminId: number): Promise<number>`; `rejectPhotos(ids: number[], adminId: number): Promise<number>`; `unapprovePhotos(ids, adminId)` (deletes public object, status `rejected`); `pendingCount(): Promise<number>`.
- HTTP: `GET /api/admin/photos?status=pending&page=` → `{ photos, pendingCount }`; `POST /api/admin/photos {action: 'approve'|'reject'|'unapprove', ids: number[]}` (≤ 100 ids) → `{ updated }`; 401 when not logged in.

- [ ] **Step 1:** Failing tests: approve moves object to `national-rally-photos/<yyyy-mm-dd>/<uuid>.jpg`, sets `reviewed_by`, `listApproved` returns it; approving the same id again returns success and doesn't throw (Review Focus #3); reject deletes staging object; unapprove removes public object; route returns 401 without cookie.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement (row lock `select … for update` per photo inside tx; storage op then status update). **Step 4:** PASS.
- [ ] **Step 5:** UI: login page; photos page with tabs Pending (badge count)/Approved/Rejected, grid of cards (image, city, name, caption, time), per-card Approve/Reject, checkboxes + "Select all" + bulk buttons, auto-refresh pending every 30 s, usable at 375px.
- [ ] **Step 6:** Manual: approve one of Task 8's uploads → appears on gallery wall within 60 s; reject one → staging object gone.
- [ ] **Step 7:** Commit `feat: add admin photo moderation`.

### Task 10: Poster-styled rally map

**Files:**
- Create: `lib/rally/projection.ts`, `app/national-rally/RallyMap.tsx`, `app/national-rally/RallyMap.module.css`, `tests/rally/projection.test.ts`

**Interfaces:**
- Consumes: `statePaths`, `US_MAP_VIEWBOX` from `lib/data/chapters.ts`; `MapRally = { slug; city; state; regionLabel?; lat; lng; posters: string[] /* URLs */; whenText: string; venue?: string }`.
- Produces: `project(lng: number, lat: number): [number, number]` in the `statePaths` coordinate space; `<RallyMap rallies={MapRally[]} onOpenPoster={(urls: string[], index: number) => void} />`.

- [ ] **Step 1:** Failing tests: for every seeded rally with lat/lng, `project()` lands inside the bounding box of its state's path (parse path numbers from `statePaths[state]`); Seattle projects left of Boston and above Miami.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement: `d3-geo` `geoAlbersUsa()` with scale/translate fitted to the existing paths (fit by least squares on a handful of state bbox centers vs. projected state centroid lat/lng; hard-code the resulting constants with a comment on how they were derived).
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Component: navy background panel; states with a rally pink, others light blue, white strokes; white dot + label per city (labels offset to avoid overlap, as on the poster); Bay Area cities drawn in an inset box lower-left (a second `<svg>` with a viewBox zoomed on the Bay Area, dots projected the same way), and a single "Bay Area" marker on the main map. Hover (pointer: fine) → popup with poster thumbnail(s), city, `whenText`, venue; click/tap → pinned popup with close button, closes on Esc/outside click; no posters → `Poster coming soon / 海报即将发布`. Thumbnail click → `onOpenPoster`.
- [ ] **Step 6:** Manual compare against `public/assets/jacky_liang_day.png` at desktop and 375px.
- [ ] **Step 7:** Commit `feat: add poster-styled national rally map`.

### Task 11: `/national-rally` page, directory, organizer form

**Files:**
- Create: `lib/rally/rallies.ts`, `lib/rally/format.ts`, `app/national-rally/{page.tsx,RallyDirectory.tsx,PosterLightbox.tsx,SubmitRallyForm.tsx,NationalRally.module.css}`, `app/api/rally/submit/route.ts`, `tests/rally/format.test.ts`

**Interfaces:**
- Consumes: Tasks 2,5,6,10.
- Produces: `listPublishedRallies(): Promise<RallyWithPosters[]>`; `createSubmission(input: RallySubmissionInput, ipHash: string): Promise<{ rallyId: number; posterUpload?: { url: string } }>` (status `pending`, poster row with `staging_path`); `formatRallyTime(startsAt: string | null, timezone: string, timeNote: string | null): string`; `mapsUrl(address: string): string`.
- HTTP: `POST /api/rally/submit` → `{ ok: true, posterUploadUrl? }` | 400 | 429.

- [ ] **Step 1:** Failing tests: `formatRallyTime("2026-12-12T22:00:00Z","America/Los_Angeles",null)` → `"Sat, Dec 12 · 2:00 PM PST"`; same instant with `America/New_York` → `"Sat, Dec 12 · 5:00 PM EST"`; `formatRallyTime(null,…,null)` → `"Details coming soon / 详情即将公布"`; `timeNote` wins when `startsAt` null; `mapsUrl("6023 Fort Hamilton Pkwy, Brooklyn")` → `https://www.google.com/maps/search/?api=1&query=6023%20Fort%20Hamilton%20Pkwy%2C%20Brooklyn`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** Page (server component, `force-dynamic`): hero (title "全美梁杰财纪念日 · National Jacky Liang Day", 12/12, buttons "Find your city" → `#directory`, "Upload rally photos" → `/national-rally-gallery-wall`); `RallyMap`; `RallyDirectory` cards styled after the reference screenshot (date block 12月/12/周六, pink-brown location line, title, time, Maps link, organizer/contact, RSVP link, poster thumbnails → `PosterLightbox` with prev/next and Download button using `<a href download>` to the poster URL with `target=_blank` fallback); state select + text filter; "Online" card last. `SubmitRallyForm` at bottom with honeypot, success message "Thanks — we'll review and publish it soon / 感谢提交，审核后发布", and `mailto:info@ucausa.org` fallback; poster PUT via signed URL.
- [ ] **Step 6:** Manual: submit a test rally → row `pending`, not shown on page.
- [ ] **Step 7:** Commit `feat: add national rally page and organizer submissions`.

### Task 12: Admin rallies and admins management

**Files:**
- Create: `app/api/admin/rallies/route.ts`, `app/api/admin/admins/route.ts`, `app/admin/rallies/page.tsx`, `app/admin/admins/page.tsx`
- Modify: `lib/rally/rallies.ts`, `tests/rally/rallies.test.ts`

**Interfaces:**
- Produces: `listAllRallies(): Promise<RallyWithPosters[]>`; `upsertRally(input: RallyEditInput, adminId: number): Promise<number>`; `setRallyStatus(id: number, status: RallyStatus): Promise<void>` (publishing a pending rally publishes its staged posters via Task 5 `publish`); `addPosterByUrl(rallyId, url)`; `addPosterUpload(rallyId, contentType): Promise<{ uploadUrl: string; posterId: number }>`; `removePoster(posterId)`. Admins: `listAdmins()`, `addAdmin(email, name): Promise<{ tempPassword: string }>`, `removeAdmin(id, actingAdminId)` (refuses self → 400), `changePassword(adminId, current, next)` (min length 10).

- [ ] **Step 1:** Failing tests: publishing a pending submission with a staged poster results in a public poster URL under `national-jacky-liang-day-posters/submissions/`; `removeAdmin(self)` throws; `changePassword` with wrong current fails; all routes 401 without session.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** PASS.
- [ ] **Step 5:** UI: rallies table (city, state, time, status, poster count) with filter Pending/Published/Hidden, edit form (all fields, timezone select of US zones, poster list with add by upload/URL, remove), Publish/Hide buttons. Admins page: list, add (shows temp password once), remove, change own password.
- [ ] **Step 6:** Commit `feat: add admin rally and account management`.

### Task 13: Entry points and handover docs

**Files:**
- Modify: `components/Header.tsx` (NAV_ITEMS), `app/HomeHero.tsx` (slide link), `README.md`
- Create: `docs/national-rally-handover.md`

- [ ] **Step 1:** Add nav item after HOME: `{ label: "12/12 RALLY", href: "/national-rally", dropdown: [{ label: "Rally Map & Posters", href: "/national-rally" }, { label: "Photo Wall", href: "/national-rally-gallery-wall" }] }`.
- [ ] **Step 2:** In `HomeHero.tsx` add optional `href?: string` to `Slide`; the `jacky_liang_day.png` slide gets `href: "/national-rally"` and renders a full-slide `Link` (same overlay-button technique as `heroSlideButton`). This commit includes the user's pre-existing uncommitted `HomeHero.tsx`, `Home.module.css`, `HeroPopup.*`, `jacky_liang_day.png` and the staged deletion of `thanksgiving_UCA.jpg` — ask the user before committing those.
- [ ] **Step 3:** Handover guide: admin URL, how to log in/change password, approving/rejecting/bulk, takedown requests (delete in Approved tab), adding/editing rallies and posters, reviewing organizer submissions, adding admins, where files live, how to redeploy. No passwords in the file.
- [ ] **Step 4:** README: env vars, local setup (ADC impersonation), `db:migrate`, `db:seed`, `admin:create`, deploy flags.
- [ ] **Step 5:** `npm run lint && npm test && npm run build` → all pass.
- [ ] **Step 6:** Commit `feat: link national rally from nav and homepage; add handover guide`.

### Task 14: Deploy and end-to-end verification

- [ ] **Step 1:** Deploy: `gcloud run deploy ucausa-web --source . --region us-central1 --allow-unauthenticated --add-cloudsql-instances silken-facet-484302-s2:us-central1:ucausa-db --set-env-vars INSTANCE_CONNECTION_NAME=…,DB_NAME=ucausa,DB_USER=ucausa_app,STAGING_BUCKET=ucausa-rally-staging,PUBLIC_BUCKET=objects.ucausa.org --set-secrets DB_PASSWORD=rally-db-password:latest,SESSION_SECRET=rally-session-secret:latest,IP_HASH_SALT=rally-ip-salt:latest`. Confirm with the user before deploying (production).
- [ ] **Step 2:** On production at a 375px viewport and on a real phone if available: map hover/pin, poster lightbox + download, upload 3 photos (one HEIC from iPhone if possible), log in as admin, approve → visible on wall, reject → gone, submit a test rally → publish → visible → hide it again. Delete test data.
- [ ] **Step 3:** Report to the user: URLs, admin temp passwords (in chat only), anything not verified.

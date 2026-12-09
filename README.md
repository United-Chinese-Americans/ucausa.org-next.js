This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploying to Google Cloud Run

The app builds as a standalone Node server (`output: "standalone"` in `next.config.ts`)
packaged by the `Dockerfile`. Cloud Build builds the image remotely, so Docker is not
needed locally.

```bash
gcloud run deploy ucausa-web \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

## National rally (12/12 National Jacky Liang Day)

Pages: `/national-rally`, `/national-rally-gallery-wall`, `/admin`. Coordinator guide: `docs/national-rally-handover.md`.
Design: `docs/superpowers/specs/2026-12-08-national-rally-design.md`.

**How it fits together.** Rally details, photo metadata and admin accounts live in Cloud SQL Postgres
(`ucausa-db`, database `ucausa`), reached with `@google-cloud/cloud-sql-connector`. Browsers upload photos and
posters straight to the private bucket `ucausa-rally-staging` using 15-minute V4 signed URLs. Approving copies
the file into the public bucket `objects.ucausa.org` (`national-rally-photos/` or
`national-jacky-liang-day-posters/submissions/`). Admin sessions are HMAC-signed httpOnly cookies.

**Environment** (`.env.local` locally; Cloud Run env vars and Secret Manager in production):

| Variable | Value |
|---|---|
| `INSTANCE_CONNECTION_NAME` | `silken-facet-484302-s2:us-central1:ucausa-db` |
| `DB_NAME` / `DB_USER` | `ucausa` / `ucausa_app` |
| `DB_PASSWORD` | secret `rally-db-password` |
| `SESSION_SECRET` | secret `rally-session-secret` |
| `IP_HASH_SALT` | secret `rally-ip-salt` |
| `STAGING_BUCKET` / `PUBLIC_BUCKET` | `ucausa-rally-staging` / `objects.ucausa.org` |

**Local setup.** Signing upload URLs needs a service account, so local credentials impersonate the runtime one:

```bash
gcloud auth application-default login \
  --impersonate-service-account=985949512794-compute@developer.gserviceaccount.com
# write .env.local with the variables above (values: gcloud secrets versions access latest --secret=<name>)
npm run db:migrate        # apply db/migrations/*.sql
npm run db:seed           # load/refresh rallies from lib/rally/seed-data.ts (safe to re-run; overwrites seeded rows)
npm run admin:create -- someone@example.com "Name"   # create an admin or reset their password
npm test                  # unit tests; also live DB/bucket tests when .env.local is present
```

**Deploy** (adds the database connection and secrets to the existing command). `--max-instances 4` keeps
connections within the db-f1-micro limit (~25): each instance opens at most 5; public reads are cached in memory.

```bash
gcloud run deploy ucausa-web --source . --region us-central1 --allow-unauthenticated \
  --max-instances 4 \
  --add-cloudsql-instances silken-facet-484302-s2:us-central1:ucausa-db \
  --set-env-vars INSTANCE_CONNECTION_NAME=silken-facet-484302-s2:us-central1:ucausa-db,DB_NAME=ucausa,DB_USER=ucausa_app,STAGING_BUCKET=ucausa-rally-staging,PUBLIC_BUCKET=objects.ucausa.org \
  --set-secrets DB_PASSWORD=rally-db-password:latest,SESSION_SECRET=rally-session-secret:latest,IP_HASH_SALT=rally-ip-salt:latest
```

Note: `npm run db:seed` overwrites the seeded cities' details with `lib/rally/seed-data.ts`. After admins start
editing rallies in `/admin/rallies`, don't re-run it unless you mean to reset those edits.

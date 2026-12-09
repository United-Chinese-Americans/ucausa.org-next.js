# National rally — Google Cloud setup (done 2026-12-08)

Project `silken-facet-484302-s2`, region `us-central1`.

```bash
gcloud services enable sqladmin.googleapis.com secretmanager.googleapis.com iamcredentials.googleapis.com
gcloud sql instances create ucausa-db --database-version=POSTGRES_16 --edition=ENTERPRISE --tier=db-f1-micro \
  --region=us-central1 --storage-size=10 --backup
gcloud sql databases create ucausa --instance=ucausa-db
gcloud sql users create ucausa_app --instance=ucausa-db --password=<from secret rally-db-password>

gcloud storage buckets create gs://ucausa-rally-staging --location=us-central1 \
  --uniform-bucket-level-access --public-access-prevention
gcloud storage buckets update gs://ucausa-rally-staging --cors-file=cors.json --lifecycle-file=life.json
#   cors.json: PUT/GET/HEAD, header Content-Type, origins https://ucausa.org, https://www.ucausa.org,
#              https://ucausa-web-zg4g2wizsq-uc.a.run.app, https://ucausa-web-985949512794.us-central1.run.app,
#              http://localhost:3000
#   life.json: delete objects older than 30 days

SA=985949512794-compute@developer.gserviceaccount.com
gcloud projects add-iam-policy-binding silken-facet-484302-s2 --member=serviceAccount:$SA --role=roles/cloudsql.client
gcloud projects add-iam-policy-binding silken-facet-484302-s2 --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor
gcloud storage buckets add-iam-policy-binding gs://ucausa-rally-staging --member=serviceAccount:$SA --role=roles/storage.objectAdmin
gcloud storage buckets add-iam-policy-binding gs://objects.ucausa.org --member=serviceAccount:$SA --role=roles/storage.objectAdmin
gcloud iam service-accounts add-iam-policy-binding $SA --member=serviceAccount:$SA --role=roles/iam.serviceAccountTokenCreator
gcloud iam service-accounts add-iam-policy-binding $SA --member=user:info@ucausa.org --role=roles/iam.serviceAccountTokenCreator

# secrets: rally-db-password, rally-session-secret, rally-ip-salt (random hex)
```

The public bucket `objects.ucausa.org` access settings were not changed.

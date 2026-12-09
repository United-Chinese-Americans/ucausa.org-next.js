-- National Jacky Liang Day: rallies, posters, photos, admins.
-- Images live in GCS; this database holds only metadata.

create table admins (
  id serial primary key,
  email text not null unique,
  password_hash text not null,
  name text not null default '',
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table rallies (
  id serial primary key,
  slug text not null unique,
  city text not null,
  state text not null default '',
  region_label text,
  lat double precision,
  lng double precision,
  starts_at timestamptz,
  timezone text not null default 'America/New_York',
  time_note text,
  venue_name text,
  venue_address text,
  maps_url text,
  organizer text,
  contact text,
  rsvp_url text,
  status text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  submitted_by_contact text,
  submitted_ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rallies_status_idx on rallies (status);

create table rally_posters (
  id serial primary key,
  rally_id integer not null references rallies (id) on delete cascade,
  -- Public URL once published; null while the upload waits in the staging bucket.
  url text,
  staging_path text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index rally_posters_rally_idx on rally_posters (rally_id, sort_order);

create table photos (
  id serial primary key,
  upload_batch_id uuid not null,
  staging_path text not null,
  object_path text,
  url text,
  width integer,
  height integer,
  city text not null,
  state text not null default '',
  rally_id integer references rallies (id) on delete set null,
  submitter_name text not null default 'Anonymous',
  caption text not null default '' check (char_length(caption) <= 200),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  uploaded boolean not null default false,
  ip_hash text not null,
  consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by integer references admins (id) on delete set null
);
create index photos_status_created_idx on photos (status, created_at desc);
create index photos_city_idx on photos (city);

create table rate_limits (
  key text not null,
  window_start timestamptz not null,
  count integer not null default 0,
  primary key (key, window_start)
);

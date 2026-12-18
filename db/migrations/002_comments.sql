-- Visitor comments on event pages (first: the Jie Cai "Jacky" Liang funeral page).
-- Every comment waits for an admin to approve it before it is shown.

create table comments (
  id serial primary key,
  -- Which page the comment belongs to, e.g. 'jacky-liang-funeral'.
  event text not null,
  author_name text not null default 'Anonymous' check (char_length(author_name) <= 60),
  body text not null check (char_length(body) between 1 and 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  ip_hash text not null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by integer references admins (id) on delete set null
);
create index comments_event_status_idx on comments (event, status, id desc);
create index comments_status_idx on comments (status, id);

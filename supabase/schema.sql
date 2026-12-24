-- Wedding website: database schema.
--
-- Run once on a NEW, EMPTY Supabase project: SQL Editor > New query > paste > Run.
-- Then run seed.example.sql (edited for your wedding) and add an admin user;
-- docs/TEMPLATE.md has the steps.
--
-- Rebuilt from the columns the app reads and writes, so it holds only the
-- tables the app uses. Not meant to be run over an existing wedding database.
--
-- Security model: the browser never reads these tables. Every read and write
-- goes through the Next.js server with the secret key. The public key can do
-- two things only: sign an admin in, and upload a file to the wedding-media bucket.

begin;

-- ---------------------------------------------------------------- Tables

-- One row per ceremony. `slug` decides its design; see SLUG_KINDS in
-- content/ceremonies.server.ts.
create table public.events (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  date          date,
  start_time    time,
  end_time      time,
  location_name text,
  venue_name    text,
  address       text,
  maps_url      text,
  description   text,
  dress_code    text,
  instructions  text,
  is_active     boolean not null default true,
  sort_order    integer not null default 0,
  live_status   text not null default 'upcoming'
                check (live_status in ('upcoming', 'live', 'completed', 'delayed')),
  live_message  text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- A person or family. notes = 'open-link' marks a link with no name on it
-- (lib/invitations/openLink.ts).
create table public.guests (
  id           uuid primary key default gen_random_uuid(),
  display_name text not null,
  notes        text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- One private link. The raw token is never stored: token_hash (SHA-256) finds
-- the invitation; token_encrypted (AES-256-GCM) lets the admin copy the link again.
create table public.invitations (
  id              uuid primary key default gen_random_uuid(),
  guest_id        uuid not null references public.guests (id) on delete cascade,
  token_hash      text not null unique,
  token_encrypted text,
  status          text not null default 'active' check (status in ('active', 'inactive')),
  expires_at      timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index invitations_guest_id_idx on public.invitations (guest_id);

-- Which ceremonies each invitation includes.
create table public.invitation_events (
  invitation_id uuid not null references public.invitations (id) on delete cascade,
  event_id      uuid not null references public.events (id) on delete cascade,
  created_at    timestamptz not null default now(),
  primary key (invitation_id, event_id)
);
create index invitation_events_event_id_idx on public.invitation_events (event_id);

-- One reply per invitation. The app upserts on invitation_id, so it must be unique.
create table public.rsvps (
  id            uuid primary key default gen_random_uuid(),
  invitation_id uuid not null unique references public.invitations (id) on delete cascade,
  status        text not null check (status in ('attending', 'not_attending')),
  submitted_at  timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- Who may use /admin. Signing in is not enough; the user must be listed here.
create table public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Announcements on /live.
create table public.wedding_updates (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid references public.events (id) on delete set null,
  title        text not null,
  message      text,
  update_type  text not null default 'update'
               check (update_type in ('update', 'announcement', 'schedule', 'food', 'transport', 'highlight')),
  is_pinned    boolean not null default false,
  is_active    boolean not null default true,
  published_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Guest photos and videos. Nothing appears on /live until an admin approves it.
create table public.wedding_media (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid references public.events (id) on delete set null,
  media_type   text not null check (media_type in ('photo', 'video', 'reel')),
  media_url    text not null,
  caption      text,
  guest_name   text,
  source       text not null default 'guest',
  status       text not null default 'pending'
               check (status in ('pending', 'approved', 'rejected', 'hidden')),
  is_featured  boolean not null default false,
  moderated_at timestamptz,
  created_at   timestamptz not null default now()
);
create index wedding_media_status_idx on public.wedding_media (status, created_at desc);

create table public.media_reactions (
  id         uuid primary key default gen_random_uuid(),
  media_id   uuid not null references public.wedding_media (id) on delete cascade,
  reaction   text not null check (reaction in ('heart', 'fire', 'laugh', 'wow')),
  created_at timestamptz not null default now()
);
create index media_reactions_media_id_idx on public.media_reactions (media_id);

-- ---------------------------------------------------------------- Access

-- Row level security on, with no policies, plus no grants: the public key gets
-- nothing. The secret key (service_role) is the only way in.
alter table public.events            enable row level security;
alter table public.guests            enable row level security;
alter table public.invitations       enable row level security;
alter table public.invitation_events enable row level security;
alter table public.rsvps             enable row level security;
alter table public.admin_users       enable row level security;
alter table public.wedding_updates   enable row level security;
alter table public.wedding_media     enable row level security;
alter table public.media_reactions   enable row level security;

revoke all on
  public.events, public.guests, public.invitations, public.invitation_events,
  public.rsvps, public.admin_users, public.wedding_updates, public.wedding_media,
  public.media_reactions
from anon, authenticated;

grant usage on schema public to service_role;
grant select, insert, update, delete on
  public.events, public.guests, public.invitations, public.invitation_events,
  public.rsvps, public.admin_users, public.wedding_updates, public.wedding_media,
  public.media_reactions
to service_role;

-- ---------------------------------------------------------------- Storage

-- wedding-media: guests upload from /live. Public, so a file can be opened by
-- anyone who knows its exact (random) address, even before it is approved.
-- 50 MB per file, matching the limit in components/live/UploadMoment.tsx.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wedding-media', 'wedding-media', true, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif',
        'video/mp4', 'video/webm', 'video/quicktime']
);

-- kankotri-private: the printed card's ceremony pages, served only by the
-- guarded API route.
insert into storage.buckets (id, name, public)
values ('kankotri-private', 'kankotri-private', false);

-- Upload only, and only under guest/. No select policy: files can't be listed.
create policy "Guests can upload wedding media"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'wedding-media' and (storage.foldername(name))[1] = 'guest');

commit;

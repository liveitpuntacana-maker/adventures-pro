-- JusCollege transfer registrations (page /juscollege2).
-- Run once in Supabase: SQL Editor > New query > paste > Run.
--
-- Privacy: both tables have row level security ON and NO policies, so the
-- public (anon) key can read and write nothing. Only the server of the site,
-- which holds the service role key, touches them.

create table if not exists jc_invites (
  id          bigint generated always as identity primary key,
  ref         text   not null unique,        -- short reference printed next to each link, e.g. JC-0001
  token_hash  text   not null unique,        -- sha256 of the secret in the link; the secret itself is never stored
  created_at  timestamptz not null default now()
);

create table if not exists jc_registrations (
  id               bigint generated always as identity primary key,
  invite_id        bigint not null unique references jc_invites (id),  -- UNIQUE = one registration per link
  edit_key_hash    text   not null,          -- lets the same browser correct its data; a forwarded link cannot
  locale           text   not null,
  first_name       text   not null,
  last_name        text   not null,
  email            text   not null,
  phone            text   not null,
  college          text   not null,
  hotel            text   not null,
  arrival_date     date   not null,
  arrival_airline  text   not null,
  arrival_flight   text   not null,
  arrival_time     text   not null,          -- 24h HH:MM
  departure_date   date   not null,
  departure_airline text  not null,
  departure_flight text   not null,
  departure_time   text   not null,          -- 24h HH:MM
  notes            text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

alter table jc_invites       enable row level security;
alter table jc_registrations enable row level security;

revoke all on jc_invites       from anon, authenticated;
revoke all on jc_registrations from anon, authenticated;

-- Handy view for the airport list: arrivals ordered by date and time.
create or replace view jc_arrivals as
  select r.arrival_date, r.arrival_time, r.arrival_airline, r.arrival_flight,
         r.first_name, r.last_name, r.phone, r.hotel, r.college, i.ref
  from jc_registrations r join jc_invites i on i.id = r.invite_id
  order by r.arrival_date, r.arrival_time;

create or replace view jc_departures as
  select r.departure_date, r.departure_time, r.departure_airline, r.departure_flight,
         r.first_name, r.last_name, r.phone, r.hotel, r.college, i.ref
  from jc_registrations r join jc_invites i on i.id = r.invite_id
  order by r.departure_date, r.departure_time;

revoke all on jc_arrivals   from anon, authenticated;
revoke all on jc_departures from anon, authenticated;

-- JusCollege QR codes and airport scans. Run once in Supabase after juscollege.sql:
-- SQL Editor > New query > paste > Run.

-- 1) Each registration gets a long random code for its QR (64 hex characters, made by the database).
alter table jc_registrations
  add column if not exists qr_token text not null
  default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''));

create unique index if not exists jc_registrations_qr_token_key on jc_registrations (qr_token);

-- 2) One row per confirmed pickup. UNIQUE (registration_id, leg) is the single-use lock:
--    a QR can be confirmed once for the arrival and once for the departure, never twice.
create table if not exists jc_scans (
  id               bigint generated always as identity primary key,
  registration_id  bigint not null references jc_registrations (id) on delete cascade,
  leg              text   not null check (leg in ('arrival', 'departure')),
  scanned_at       timestamptz not null default now(),
  scanned_by       text,                       -- name the staff member typed when entering the PIN
  unique (registration_id, leg)
);

alter table jc_scans add column if not exists scanned_by text;
alter table jc_scans enable row level security;
revoke all on jc_scans from anon, authenticated;
grant select, insert on jc_scans to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select, insert, update on jc_registrations to service_role;

-- 3) The airport lists now show whether each pickup was already confirmed.
create or replace view jc_arrivals as
  select r.arrival_date, r.arrival_time, r.arrival_airline, r.arrival_flight,
         r.first_name, r.last_name, r.phone, r.hotel, r.college, i.ref,
         (select s.scanned_at from jc_scans s where s.registration_id = r.id and s.leg = 'arrival') as picked_up_at,
         (select s.scanned_by from jc_scans s where s.registration_id = r.id and s.leg = 'arrival') as picked_up_by
  from jc_registrations r join jc_invites i on i.id = r.invite_id
  order by r.arrival_date, r.arrival_time;

create or replace view jc_departures as
  select r.departure_date, r.departure_time, r.departure_airline, r.departure_flight,
         r.first_name, r.last_name, r.phone, r.hotel, r.college, i.ref,
         (select s.scanned_at from jc_scans s where s.registration_id = r.id and s.leg = 'departure') as picked_up_at,
         (select s.scanned_by from jc_scans s where s.registration_id = r.id and s.leg = 'departure') as picked_up_by
  from jc_registrations r join jc_invites i on i.id = r.invite_id
  order by r.departure_date, r.departure_time;

revoke all on jc_arrivals, jc_departures from anon, authenticated;
grant select on jc_arrivals, jc_departures to service_role;

-- =====================================================
-- Vitalis Health: Complete Supabase PostgreSQL Schema
-- Run this script once in Supabase Dashboard > SQL Editor
-- =====================================================

-- 1. Auth Profiles & Login Tracking (matches supabase-integration.js)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'patient',
  last_login_at timestamptz,
  login_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.login_events (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete cascade,
  email text,
  role text,
  user_agent text,
  logged_in_at timestamptz not null default now()
);

create or replace view public.logged_in_profiles as
select id, email, full_name, phone, role, last_login_at, login_count
from public.profiles
where login_count > 0
order by last_login_at desc;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(excluded.full_name, ''), public.profiles.full_name),
        phone = coalesce(nullif(excluded.phone, ''), public.profiles.phone);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.record_login(p_user_agent text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_role text;
begin
  if v_uid is null then
    return;
  end if;

  select email, role into v_email, v_role
  from public.profiles
  where id = v_uid;

  update public.profiles
  set last_login_at = now(),
      login_count = coalesce(login_count, 0) + 1
  where id = v_uid;

  insert into public.login_events (user_id, email, role, user_agent)
  values (v_uid, v_email, coalesce(v_role, 'patient'), left(coalesce(p_user_agent, ''), 500));
end;
$$;

-- 2. Clinical & Hospital Portal Tables
create table if not exists public.hospital_users (
  id text primary key,
  login_id text unique not null,
  pw_hash text not null,
  role text not null check (role in ('PATIENT', 'DOCTOR', 'STAFF', 'ADMIN')),
  name text not null,
  active boolean not null default true,
  pid text,
  doc text,
  spec text,
  exp text,
  fee integer,
  created_at timestamptz not null default now()
);

create table if not exists public.patients (
  pid text primary key,
  name text not null,
  age integer not null check (age >= 0 and age <= 125),
  dob text,
  gender text not null check (gender in ('Female', 'Male', 'Other')),
  blood text not null check (blood in ('O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-')),
  phone text not null,
  email text unique not null,
  address text,
  emergency_contact_name text,
  emergency_contact_phone text,
  hist text not null default 'No prior conditions reported.',
  registered_on text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id text primary key,
  pid text not null references public.patients (pid) on delete cascade,
  pn text not null,
  doc text not null,
  dn text not null,
  spec text not null,
  date text not null,
  slot text not null,
  reason text not null,
  st text not null check (st in ('Scheduled', 'Completed', 'Cancelled')),
  created_at timestamptz not null default now()
);

-- Prevent double-booking the same doctor or same patient in an active slot
create unique index if not exists idx_appointments_doctor_slot
  on public.appointments (doc, date, slot)
  where st <> 'Cancelled';

create unique index if not exists idx_appointments_patient_slot
  on public.appointments (pid, date, slot)
  where st <> 'Cancelled';

create table if not exists public.prescriptions (
  id text primary key,
  apt text not null,
  pid text not null references public.patients (pid) on delete cascade,
  pn text not null,
  doc text not null,
  dn text not null,
  dx text not null,
  meds jsonb not null default '[]'::jsonb,
  note text not null,
  date text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.invoices (
  id text primary key,
  apt text not null,
  pid text not null references public.patients (pid) on delete cascade,
  pn text not null,
  items jsonb not null default '[]'::jsonb,
  total integer not null check (total >= 0),
  paid boolean not null default false,
  method text,
  rcpt text,
  date text not null,
  paid_at text,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id text primary key,
  ts text not null,
  role text not null,
  who text not null,
  act text not null,
  det text not null,
  created_at timestamptz not null default now()
);

-- 3. Row-Level Security
alter table public.profiles enable row level security;
alter table public.login_events enable row level security;
alter table public.hospital_users enable row level security;
alter table public.patients enable row level security;
alter table public.appointments enable row level security;
alter table public.prescriptions enable row level security;
alter table public.invoices enable row level security;
alter table public.audit_logs enable row level security;

-- Auth profiles policies
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
  for select using (
    auth.uid() = id
    or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

drop policy if exists "login_events_select_admin" on public.login_events;
create policy "login_events_select_admin" on public.login_events
  for select using (
    exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
  );

-- Clinical portal policies (usable across patient self-registration & clinician portals)
drop policy if exists "hospital_users_portal_all" on public.hospital_users;
create policy "hospital_users_portal_all" on public.hospital_users
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "patients_portal_all" on public.patients;
create policy "patients_portal_all" on public.patients
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "appointments_portal_all" on public.appointments;
create policy "appointments_portal_all" on public.appointments
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "prescriptions_portal_all" on public.prescriptions;
create policy "prescriptions_portal_all" on public.prescriptions
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "invoices_portal_all" on public.invoices;
create policy "invoices_portal_all" on public.invoices
  for all to anon, authenticated using (true) with check (true);

drop policy if exists "audit_logs_portal_all" on public.audit_logs;
create policy "audit_logs_portal_all" on public.audit_logs
  for all to anon, authenticated using (true) with check (true);

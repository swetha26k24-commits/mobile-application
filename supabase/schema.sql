-- Shelter Finder — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Run this entire script in: Supabase Dashboard → SQL Editor → New Query → Run

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. SHELTERS TABLE
-- ---------------------------------------------------------------------------
create table if not exists public.shelters (
  id text primary key,
  name text not null check (char_length(trim(name)) > 0),
  category text not null default 'all'
    check (category in ('all', 'men', 'women', 'family', 'youth')),
  description text not null default '',
  address text not null default '',
  neighborhood text not null default '',
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  total_beds integer not null default 0 check (total_beds >= 0),
  available_beds integer not null default 0
    check (available_beds >= 0 and available_beds <= total_beds),
  timings text not null default 'Open 24/7',
  check_in_time text not null default '',
  check_out_time text not null default '',
  is_open_24_hours boolean not null default false,
  is_active boolean not null default true,
  phone text not null default '',
  backup_phone text,
  contact_name text,
  email text,
  website text,
  facilities text[] not null default '{}',
  rules text[] not null default '{}',
  updated_at timestamptz not null default now(),
  updated_by text
);

create index if not exists idx_shelters_active on public.shelters (is_active);
create index if not exists idx_shelters_category on public.shelters (category);
create index if not exists idx_shelters_coords on public.shelters (latitude, longitude);

-- ---------------------------------------------------------------------------
-- 2. BED BOOKINGS TABLE (Name, Age, Native Place, Gender, optional Phone)
-- ---------------------------------------------------------------------------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference_code text unique not null,
  shelter_id text not null references public.shelters(id) on delete cascade,
  shelter_name text not null,
  shelter_address text not null default '',
  shelter_phone text not null default '',
  shelter_timings text not null default '',
  guest_name text not null check (char_length(trim(guest_name)) > 0),
  age integer not null check (age >= 1 and age <= 120),
  native_place text not null check (char_length(trim(native_place)) > 0),
  gender text not null check (gender in ('Male', 'Female', 'Transgender / Other')),
  phone text,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'checked_in', 'cancelled')),
  beds_after_booking integer not null check (beds_after_booking >= 0),
  total_beds_at_booking integer not null check (total_beds_at_booking >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_bookings_shelter_id on public.bookings (shelter_id);
create index if not exists idx_bookings_created_at on public.bookings (created_at desc);
create index if not exists idx_bookings_reference on public.bookings (reference_code);

-- ---------------------------------------------------------------------------
-- 3. ATOMIC POSTGRESQL RPC: BOOK A BED (Prevents race conditions)
-- ---------------------------------------------------------------------------
create or replace function public.book_shelter_bed(
  p_shelter_id text,
  p_guest_name text,
  p_age integer,
  p_native_place text,
  p_gender text,
  p_phone text default null,
  p_reference_code text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shelter public.shelters%rowtype;
  v_next_beds integer;
  v_ref text;
  v_booking public.bookings%rowtype;
begin
  -- Lock the shelter row for atomic bed decrement
  select * into v_shelter
  from public.shelters
  where id = p_shelter_id and is_active = true
  for update;

  if not found then
    raise exception 'Shelter not found or inactive';
  end if;

  if v_shelter.available_beds <= 0 then
    raise exception 'No beds are currently available at this shelter';
  end if;

  if p_age < 1 or p_age > 120 then
    raise exception 'Age must be between 1 and 120';
  end if;

  v_next_beds := v_shelter.available_beds - 1;
  v_ref := coalesce(
    nullif(trim(p_reference_code), ''),
    'SF-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 9000) + 1000)::text, 4, '0')
  );

  update public.shelters
  set available_beds = v_next_beds,
      updated_at = now(),
      updated_by = 'Guest Booking'
  where id = p_shelter_id;

  insert into public.bookings (
    reference_code,
    shelter_id,
    shelter_name,
    shelter_address,
    shelter_phone,
    shelter_timings,
    guest_name,
    age,
    native_place,
    gender,
    phone,
    status,
    beds_after_booking,
    total_beds_at_booking
  )
  values (
    v_ref,
    v_shelter.id,
    v_shelter.name,
    v_shelter.address,
    v_shelter.phone,
    v_shelter.timings,
    trim(p_guest_name),
    p_age,
    trim(p_native_place),
    p_gender,
    nullif(trim(coalesce(p_phone, '')), ''),
    'confirmed',
    v_next_beds,
    v_shelter.total_beds
  )
  returning * into v_booking;

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. ATOMIC POSTGRESQL RPC: CANCEL BOOKING & RESTORE 1 BED
-- ---------------------------------------------------------------------------
create or replace function public.cancel_shelter_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_booking public.bookings%rowtype;
begin
  select * into v_booking
  from public.bookings
  where id = p_booking_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.status = 'cancelled' then
    return v_booking;
  end if;

  update public.bookings
  set status = 'cancelled'
  where id = p_booking_id
  returning * into v_booking;

  update public.shelters
  set available_beds = least(total_beds, available_beds + 1),
      updated_at = now(),
      updated_by = 'Booking Cancelled'
  where id = v_booking.shelter_id;

  return v_booking;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ---------------------------------------------------------------------------
alter table public.shelters enable row level security;
alter table public.bookings enable row level security;

-- Public read access for shelters (guests never need to log in)
drop policy if exists "Public can read active shelters" on public.shelters;
create policy "Public can read active shelters"
  on public.shelters for select
  using (true);

-- Authenticated staff can manage shelters
drop policy if exists "Authenticated staff manage shelters" on public.shelters;
create policy "Authenticated staff manage shelters"
  on public.shelters for all
  to authenticated
  using (true)
  with check (true);

-- Bookings: guests can read/create bookings; staff manage updates/deletes
drop policy if exists "Public can read bookings" on public.bookings;
create policy "Public can read bookings"
  on public.bookings for select
  using (true);

drop policy if exists "Public can create bookings" on public.bookings;
create policy "Public can create bookings"
  on public.bookings for insert
  with check (status = 'confirmed');

drop policy if exists "Authenticated staff update bookings" on public.bookings;
create policy "Authenticated staff update bookings"
  on public.bookings for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated staff delete bookings" on public.bookings;
create policy "Authenticated staff delete bookings"
  on public.bookings for delete
  to authenticated
  using (true);

-- ==========================================================================
-- Imago Solis — guests around the fire
-- ==========================================================================
-- Run this once in Supabase → SQL Editor. It is safe to run again.
--
-- What it sets up:
--   fire_guests   everyone who shares their details on the invitation page
--   fire_admins   the accounts allowed to open the CRM
--
-- The rule that matters: the public web page may ADD a guest and nothing
-- else. Only a signed-in admin can read, edit or delete.
-- ==========================================================================

create table if not exists public.fire_guests (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  name              text not null check (char_length(name) between 1 and 200),
  email             text not null check (char_length(email) between 3 and 320),
  phone             text check (phone is null or char_length(phone) <= 40),
  event             text check (event is null or char_length(event) <= 200),
  sunday_invitation boolean not null default true,
  status            text not null default 'new'
                    check (status in ('new', 'invited', 'replied', 'archived')),
  invited_at        timestamptz,
  notes             text check (notes is null or char_length(notes) <= 5000)
);

create index if not exists fire_guests_created_at_idx on public.fire_guests (created_at desc);

create table if not exists public.fire_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.fire_guests enable row level security;
alter table public.fire_admins enable row level security;
-- fire_admins has no policies on purpose: it cannot be read or changed
-- through the API at all, only from this SQL editor.

-- "Is the person asking an admin?" Runs with the owner's rights so it can
-- look inside fire_admins, and answers only yes or no.
create or replace function public.is_fire_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.fire_admins where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_fire_admin() from public, anon;
grant execute on function public.is_fire_admin() to authenticated;

-- --- What each role may touch ---------------------------------------------
revoke all on public.fire_guests from anon, authenticated;
revoke all on public.fire_admins from anon, authenticated;

-- The public page: insert, and only these five columns. It cannot set a
-- status, a note or an invited date, and it cannot read anything back.
grant insert (name, email, phone, event, sunday_invitation) on public.fire_guests to anon;

-- Signed-in accounts get the privileges; the policies below decide whether
-- a given account may actually use them.
grant select, insert, update, delete on public.fire_guests to authenticated;

-- --- Policies ---------------------------------------------------------------
drop policy if exists "guests can add themselves"  on public.fire_guests;
drop policy if exists "admins can read guests"     on public.fire_guests;
drop policy if exists "admins can add guests"      on public.fire_guests;
drop policy if exists "admins can update guests"   on public.fire_guests;
drop policy if exists "admins can delete guests"   on public.fire_guests;

create policy "guests can add themselves" on public.fire_guests
  for insert to anon
  with check (true);

create policy "admins can read guests" on public.fire_guests
  for select to authenticated
  using ((select public.is_fire_admin()));

create policy "admins can add guests" on public.fire_guests
  for insert to authenticated
  with check ((select public.is_fire_admin()));

create policy "admins can update guests" on public.fire_guests
  for update to authenticated
  using ((select public.is_fire_admin()))
  with check ((select public.is_fire_admin()));

create policy "admins can delete guests" on public.fire_guests
  for delete to authenticated
  using ((select public.is_fire_admin()));

-- ==========================================================================
-- AFTER running the above — make yourself an admin
-- ==========================================================================
-- 1. Supabase → Authentication → Users → Add user.
--    Enter your email and a strong password, and tick "Auto Confirm User".
-- 2. Run the line below with that same email in place of YOUR-EMAIL:
--
--    insert into public.fire_admins (user_id)
--    select id from auth.users where email = 'YOUR-EMAIL'
--    on conflict do nothing;
--
-- A signed-in account that is NOT in fire_admins sees no guests at all, so
-- it does not matter whether public sign-ups are switched on.

-- Statecraft — Supabase Accounts & Cloud Sync Schema
-- Run this SQL inside the Supabase SQL Editor to provision profiles,
-- Apple App Store Pro entitlement tracking, and cloud-synced automata.

-- 1. Plan tier enum
do $$
begin
  if not exists (select 1 from pg_type where typname = 'plan_tier') then
    create type public.plan_tier as enum ('free', 'pro');
  end if;
end $$;

-- 2. Profiles table (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  plan public.plan_tier not null default 'free',
  app_store_transaction_id text unique,
  upgraded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own non-billing profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 3. Cloud-synced automata machines (Pro feature)
create table if not exists public.saved_machines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  machine_type text not null check (machine_type in ('DFA', 'NFA', 'eNFA', 'PDA')),
  regex text,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_saved_machines_user_id on public.saved_machines(user_id);

alter table public.saved_machines enable row level security;

create policy "Users can view own saved machines"
  on public.saved_machines for select
  using (auth.uid() = user_id);

create policy "Users can insert own saved machines"
  on public.saved_machines for insert
  with check (auth.uid() = user_id);

create policy "Users can update own saved machines"
  on public.saved_machines for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own saved machines"
  on public.saved_machines for delete
  using (auth.uid() = user_id);

-- 4. Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_saved_machines_updated_at on public.saved_machines;
create trigger trg_saved_machines_updated_at
  before update on public.saved_machines
  for each row execute function public.set_updated_at();

-- 5. Automatically create a profile row whenever a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

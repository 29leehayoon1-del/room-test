-- Belde Supabase replacement schema.
-- Apply in Supabase SQL Editor only after creating a new Supabase project.
-- This migration intentionally starts with empty accounts. Do not drop Firebase yet.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  device_id text
);
create index if not exists profiles_username_idx on public.profiles (username);

-- Compatibility store for old Realtime Database paths.
create table if not exists public.game_data (
  path text primary key check (length(path) between 1 and 768),
  value jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
create index if not exists game_data_path_prefix_idx on public.game_data (path text_pattern_ops);

create table if not exists public.admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_uid uuid not null references auth.users(id) on delete cascade,
  target_uid uuid references auth.users(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.app_config (
  singleton boolean primary key default true check (singleton),
  admin_uid uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.app_config(singleton) values (true)
on conflict (singleton) do nothing;

alter table public.profiles enable row level security;
alter table public.game_data enable row level security;
alter table public.admin_audit enable row level security;
alter table public.app_config enable row level security;

drop policy if exists profiles_no_direct_access on public.profiles;
create policy profiles_no_direct_access on public.profiles
  for all to anon, authenticated using (false) with check (false);
drop policy if exists game_data_no_direct_access on public.game_data;
create policy game_data_no_direct_access on public.game_data
  for all to anon, authenticated using (false) with check (false);
drop policy if exists admin_audit_no_direct_access on public.admin_audit;
create policy admin_audit_no_direct_access on public.admin_audit
  for all to anon, authenticated using (false) with check (false);
drop policy if exists app_config_no_direct_access on public.app_config;
create policy app_config_no_direct_access on public.app_config
  for all to anon, authenticated using (false) with check (false);

create or replace function public.game_data_compare_and_swap(
  p_path text,
  p_expected_version bigint,
  p_value jsonb
) returns table(committed boolean, new_version bigint)
language plpgsql security definer set search_path = public
as $$
declare v_version bigint;
begin
  if p_expected_version = 0 then
    insert into public.game_data(path, value, version, updated_at)
    values (p_path, p_value, 1, now())
    on conflict (path) do nothing;
    if found then return query select true, 1::bigint; return; end if;
  end if;
  update public.game_data
     set value = p_value, version = version + 1, updated_at = now()
   where path = p_path and version = p_expected_version
   returning version into v_version;
  if found then return query select true, v_version;
  else return query select false, null::bigint; end if;
end;
$$;
revoke all on function public.game_data_compare_and_swap(text,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.game_data_compare_and_swap(text,bigint,jsonb) to service_role;
revoke all on public.profiles, public.game_data, public.admin_audit, public.app_config from anon, authenticated;

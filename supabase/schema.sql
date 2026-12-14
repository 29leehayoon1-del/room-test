-- Belde Supabase backend schema. Apply in the Supabase SQL Editor.
-- Accounts are new Supabase Auth accounts; Firebase passwords are not migrated.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(username) and username ~ '^[a-z0-9_]{3,24}$'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  device_id text
);
create index if not exists profiles_username_idx on public.profiles(username);

create table if not exists public.game_data (
  path text primary key check (length(path) between 1 and 768),
  value jsonb not null,
  version bigint not null default 1,
  updated_at timestamptz not null default now()
);
create index if not exists game_data_path_prefix_idx on public.game_data(path text_pattern_ops);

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
insert into public.app_config(singleton) values (true) on conflict (singleton) do nothing;

alter table public.profiles enable row level security;
alter table public.game_data enable row level security;
alter table public.admin_audit enable row level security;
alter table public.app_config enable row level security;
drop policy if exists profiles_no_direct_access on public.profiles;
create policy profiles_no_direct_access on public.profiles for all to anon, authenticated using(false) with check(false);
drop policy if exists game_data_no_direct_access on public.game_data;
create policy game_data_no_direct_access on public.game_data for all to anon, authenticated using(false) with check(false);
drop policy if exists admin_audit_no_direct_access on public.admin_audit;
create policy admin_audit_no_direct_access on public.admin_audit for all to anon, authenticated using(false) with check(false);
drop policy if exists app_config_no_direct_access on public.app_config;
create policy app_config_no_direct_access on public.app_config for all to anon, authenticated using(false) with check(false);
revoke all on public.profiles,public.game_data,public.admin_audit,public.app_config from anon,authenticated;

create or replace function public.game_data_is_admin()
returns boolean language sql stable security definer set search_path=public
as $$
 select exists(select 1 from public.profiles p where p.id=auth.uid() and p.is_admin=true);
$$;

create or replace function public.game_data_can_access(p_path text,p_write boolean,p_value jsonb default null)
returns boolean language plpgsql stable security definer set search_path=public
as $$
declare
  v_uid text := auth.uid()::text;
  v_admin boolean := public.game_data_is_admin();
  v_parts text[] := string_to_array(coalesce(p_path,''),'/');
  v_root text;
  v_owner text;
begin
  if v_uid is null then return false; end if;
  if p_path like '.info/%' then return not p_write; end if;
  if p_path='' then return v_admin and not p_write; end if;
  v_root := v_parts[1];
  v_owner := case when array_length(v_parts,1)>=2 then v_parts[2] else null end;

  if p_path='adminUid' then return v_admin and not p_write; end if;
  if v_root='profiles' then
    if array_length(v_parts,1)=1 then return v_admin and not p_write; end if;
    return (v_admin or v_owner=v_uid) and not p_write;
  end if;
  if v_root='communityWall' and array_length(v_parts,1)>=2 and v_parts[2]='posts' then
    return (not p_write) or v_admin;
  end if;
  if v_root='playtime' then
    if array_length(v_parts,1)=1 then return v_admin and not p_write; end if;
    return v_admin or v_owner=v_uid;
  end if;
  if v_root='gameRecords' then
    if array_length(v_parts,1)=1 then return v_admin and not p_write; end if;
    return v_admin or v_owner=v_uid;
  end if;
  if v_root='arenaReports' then
    if array_length(v_parts,1)=1 then return v_admin and not p_write; end if;
    return v_admin or v_owner=v_uid;
  end if;
  -- Balances, card ownership and grades are server-owned. Browser clients may read
  -- their own rows, but all writes must pass through the Vercel wallet API.
  if v_root in ('wallets133','cards144','cardGrades144') then
    return array_length(v_parts,1)>=2 and (v_admin or v_owner=v_uid) and not p_write;
  end if;
  if v_root='specialAccess' then
    return array_length(v_parts,1)>=2 and ((v_admin or v_owner=v_uid) and not p_write or v_admin and p_write);
  end if;
  if v_root in ('progress','achievements') then
    return array_length(v_parts,1)>=2 and (v_admin or v_owner=v_uid);
  end if;
  if v_root='promise1Serials' then
    if not p_write then return true; end if;
    return v_admin or (array_length(v_parts,1)=2 and p_value=to_jsonb(v_uid));
  end if;
  if v_root='adminAudit' then return v_admin; end if;
  if v_root='devices' then return v_admin or p_value=to_jsonb(v_uid); end if;
  -- Matchmaking/room paths are intentionally disabled in this solo-only migration.
  if v_root in ('publicRoomsV2','privateRoomsV2') then return false; end if;
  return false;
end;
$$;

create or replace function public.game_data_replace_timestamps(v jsonb)
returns jsonb language plpgsql
as $$
declare result jsonb; k text; child jsonb;
begin
  if v='{"__supabase_server_timestamp__":true}'::jsonb then
    return to_jsonb((extract(epoch from clock_timestamp())*1000)::bigint);
  elsif jsonb_typeof(v)='object' then
    result='{}'::jsonb;
    for k,child in select key,value from jsonb_each(v) loop
      result := result || jsonb_build_object(k,public.game_data_replace_timestamps(child));
    end loop;
    return result;
  elsif jsonb_typeof(v)='array' then
    select coalesce(jsonb_agg(public.game_data_replace_timestamps(value)),'[]'::jsonb) into result from jsonb_array_elements(v);
    return result;
  end if;
  return v;
end;
$$;

create or replace function public.game_data_jsonb_set_deep(target jsonb,path_parts text[],new_value jsonb)
returns jsonb language plpgsql immutable
as $function$
declare first_key text; rest text[]; child jsonb;
begin
  if array_length(path_parts,1)=1 then
    return jsonb_set(coalesce(target,'{}'::jsonb),path_parts,new_value,true);
  end if;
  first_key=path_parts[1];
  child=target->first_key;
  if jsonb_typeof(child)<>'object' then child='{}'::jsonb; end if;
  rest=path_parts[2:array_length(path_parts,1)];
  child=public.game_data_jsonb_set_deep(child,rest,new_value);
  return jsonb_set(coalesce(target,'{}'::jsonb),array[first_key],child,true);
end;
$function$;

create or replace function public.game_data_read(p_path text)
returns jsonb language plpgsql stable security definer set search_path=public
as $$
declare result jsonb; r record; relative text; parts text[];
begin
  if not public.game_data_can_access(p_path,false,null) then raise exception 'permission denied' using errcode='42501'; end if;
  if p_path='adminUid' then
    select to_jsonb(admin_uid::text) into result from public.app_config where singleton=true;
    return result;
  end if;
  select value into result from public.game_data where path=p_path;
  if result is null then result='{}'::jsonb; end if;
  for r in
    select path,value from public.game_data
    where path like p_path || '/%' order by length(path),path
  loop
    relative=substring(r.path from length(p_path)+2);
    parts=string_to_array(relative,'/');
    if jsonb_typeof(result)<>'object' then result='{}'::jsonb; end if;
    result=public.game_data_jsonb_set_deep(result,parts,r.value);
  end loop;
  if result='{}'::jsonb and not exists(select 1 from public.game_data where path=p_path)
     and not exists(select 1 from public.game_data where path like p_path || '/%') then return null; end if;
  return result;
end;
$$;

create or replace function public.game_data_read_version(p_path text)
returns bigint language plpgsql stable security definer set search_path=public
as $$
declare v bigint;
begin
  if not public.game_data_can_access(p_path,false,null) then raise exception 'permission denied' using errcode='42501'; end if;
  select version into v from public.game_data where path=p_path;
  return coalesce(v,0);
end;
$$;

create or replace function public.game_data_set(p_path text,p_value jsonb)
returns boolean language plpgsql security definer set search_path=public
as $$
declare v jsonb;
begin
  if not public.game_data_can_access(p_path,true,p_value) then raise exception 'permission denied' using errcode='42501'; end if;
  if p_value is null or p_value='null'::jsonb then
    delete from public.game_data where path=p_path or path like p_path || '/%';
    return true;
  end if;
  v=public.game_data_replace_timestamps(p_value);
  delete from public.game_data where path like p_path || '/%';
  insert into public.game_data(path,value,version,updated_at) values(p_path,v,1,now())
  on conflict(path) do update set value=excluded.value,version=public.game_data.version+1,updated_at=now();
  return true;
end;
$$;

create or replace function public.game_data_update(p_path text,p_patch jsonb)
returns boolean language plpgsql security definer set search_path=public
as $$
declare k text; v jsonb; base jsonb; target text;
begin
  if jsonb_typeof(p_patch)<>'object' then raise exception 'patch must be an object' using errcode='22023'; end if;
  for k,v in select key,value from jsonb_each(p_patch) loop
    if position('/' in k)>0 then
      target=case when p_path='' then k else p_path||'/'||k end;
      perform public.game_data_set(target,v);
    else
      if not public.game_data_can_access(p_path,true,v) then raise exception 'permission denied' using errcode='42501'; end if;
      select value into base from public.game_data where path=p_path;
      if jsonb_typeof(base)<>'object' then base='{}'::jsonb; end if;
      if v='null'::jsonb then base=base-k;
      else base=jsonb_set(base,array[k],public.game_data_replace_timestamps(v),true); end if;
      insert into public.game_data(path,value,version,updated_at) values(p_path,base,1,now())
      on conflict(path) do update set value=excluded.value,version=public.game_data.version+1,updated_at=now();
    end if;
  end loop;
  return true;
end;
$$;

create or replace function public.game_data_compare_and_swap(p_path text,p_expected_version bigint,p_value jsonb)
returns table(committed boolean,new_version bigint)
language plpgsql security definer set search_path=public
as $$
declare v bigint; clean jsonb;
begin
  if not public.game_data_can_access(p_path,true,p_value) then raise exception 'permission denied' using errcode='42501'; end if;
  clean=public.game_data_replace_timestamps(p_value);
  if p_expected_version=0 then
    insert into public.game_data(path,value,version,updated_at) values(p_path,clean,1,now())
    on conflict(path) do nothing;
    if found then return query select true,1::bigint; return; end if;
  end if;
  update public.game_data set value=clean,version=version+1,updated_at=now()
   where path=p_path and version=p_expected_version returning version into v;
  if found then return query select true,v;
  else return query select false,null::bigint; end if;
end;
$$;

create or replace function public.game_data_service_commit(p_expected jsonb,p_writes jsonb)
returns boolean
language plpgsql security definer set search_path=public
as $function$
declare
  write_item record;
  expected_item record;
  current_version bigint;
  clean_value jsonb;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'service role required' using errcode='42501';
  end if;
  if jsonb_typeof(p_expected)<>'object' or jsonb_typeof(p_writes)<>'object' then
    raise exception 'expected versions and writes must be JSON objects' using errcode='22023';
  end if;
  -- Serialize service transactions so concurrent inserts under a changed subtree
  -- cannot slip between the version check and the write phase.
  perform pg_advisory_xact_lock(1872026);

  -- Validate and lock every existing row under each changed path before writing.
  -- The caller supplies all observed descendant versions, so inserts/deletes
  -- racing with a transaction are detected as well as ordinary updates.
  for write_item in select key,value from jsonb_each(p_writes) order by key loop
    if write_item.key='' or length(write_item.key)>768 then
      raise exception 'invalid game data path' using errcode='22023';
    end if;
    for expected_item in
      select key,value from jsonb_each(p_expected)
      where key=write_item.key or left(key,length(write_item.key)+1)=write_item.key||'/'
      order by key
    loop
      select version into current_version
      from public.game_data where path=expected_item.key for update;
      if not found or current_version <> (expected_item.value #>> '{}')::bigint then
        return false;
      end if;
    end loop;
    if exists(
      select 1 from public.game_data d
      where (d.path=write_item.key or left(d.path,length(write_item.key)+1)=write_item.key||'/')
        and not (p_expected ? d.path)
    ) then
      return false;
    end if;
  end loop;

  -- Apply each subtree as one row, matching the legacy wallet service's
  -- atomic transaction boundary. Descendant rows are removed before upsert.
  for write_item in select key,value from jsonb_each(p_writes) order by key loop
    if write_item.value='null'::jsonb then
      delete from public.game_data
      where path=write_item.key or left(path,length(write_item.key)+1)=write_item.key||'/';
    else
      clean_value=public.game_data_replace_timestamps(write_item.value);
      delete from public.game_data
      where left(path,length(write_item.key)+1)=write_item.key||'/';
      insert into public.game_data(path,value,version,updated_at)
      values(write_item.key,clean_value,1,now())
      on conflict(path) do update
        set value=excluded.value,version=public.game_data.version+1,updated_at=now();
    end if;
  end loop;
  return true;
end;
$function$;

revoke all on function public.game_data_service_commit(jsonb,jsonb) from public,anon,authenticated;
grant execute on function public.game_data_service_commit(jsonb,jsonb) to service_role;

revoke all on function public.game_data_jsonb_set_deep(jsonb,text[],jsonb) from public,anon,authenticated;
revoke all on function public.game_data_is_admin() from public,anon,authenticated;
revoke all on function public.game_data_can_access(text,boolean,jsonb) from public,anon,authenticated;
revoke all on function public.game_data_replace_timestamps(jsonb) from public,anon,authenticated;
revoke all on function public.game_data_read(text) from public,anon;
revoke all on function public.game_data_read_version(text) from public,anon;
revoke all on function public.game_data_set(text,jsonb) from public,anon;
revoke all on function public.game_data_update(text,jsonb) from public,anon;
revoke all on function public.game_data_compare_and_swap(text,bigint,jsonb) from public,anon;
grant execute on function public.game_data_read(text) to authenticated;
grant execute on function public.game_data_read_version(text) to authenticated;
grant execute on function public.game_data_set(text,jsonb) to authenticated;
grant execute on function public.game_data_update(text,jsonb) to authenticated;
grant execute on function public.game_data_compare_and_swap(text,bigint,jsonb) to authenticated;

create or replace function public.belde_new_user_profile()
returns trigger language plpgsql security definer set search_path=public
as $$
declare uname text; admin_flag boolean := false; created_ms bigint;
begin
  uname=lower(split_part(coalesce(new.email,''),'@',1));
  if uname !~ '^[a-z0-9_]{3,24}$' then return new; end if;
  select not exists(select 1 from public.profiles where is_admin=true) into admin_flag;
  admin_flag=admin_flag and uname='belde';
  insert into public.profiles(id,username,is_admin,device_id) values(new.id,uname,admin_flag,'supabase')
  on conflict(id) do nothing;
  created_ms=(extract(epoch from coalesce(new.created_at,now()))*1000)::bigint;
  insert into public.game_data(path,value,version,updated_at)
  values('profiles/'||new.id::text,jsonb_build_object('username',uname,'isAdmin',admin_flag,'createdAt',created_ms,'deviceId','supabase','forcePasswordChange',false),1,now())
  on conflict(path) do nothing;
  if admin_flag then
    update public.app_config set admin_uid=new.id,updated_at=now() where singleton=true and admin_uid is null;
    insert into public.game_data(path,value,version,updated_at)
    values('adminUid',to_jsonb(new.id::text),1,now())
    on conflict(path) do update set value=excluded.value,version=public.game_data.version+1,updated_at=now();
  end if;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created_belde on auth.users;
create trigger on_auth_user_created_belde after insert on auth.users
for each row execute procedure public.belde_new_user_profile();

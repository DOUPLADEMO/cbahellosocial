-- HELLO! social · Supabase séma (a cbahellosocial projektben már lefutott)
-- Fiókok csak a meghívólistán szereplő címekre jöhetnek létre; a szerepet a lista adja.
create extension if not exists pgcrypto;

create table public.hs_allowlist (
  email text primary key check (email = lower(email)),
  name text not null,
  org text not null,
  role text not null check (role in ('superadmin','user')),
  active boolean not null default true,
  invited_by text,
  created_at timestamptz not null default now()
);

create table public.hs_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  name text not null,
  org text not null,
  role text not null check (role in ('superadmin','user')),
  created_at timestamptz not null default now()
);

create table public.hs_events (
  id uuid primary key default gen_random_uuid(),
  post_id text not null,
  type text not null check (type in ('comment','approve','changes','status','caption','pin','resolve','reaction')),
  author_id uuid not null default auth.uid() references auth.users(id) on delete set null,
  author text not null default '',
  org text,
  role text not null default 'client' check (role in ('agency','client')),
  body text,
  data jsonb not null default '{}'::jsonb,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index hs_events_post_idx on public.hs_events (post_id, created_at);
create index hs_events_created_idx on public.hs_events (created_at);

-- A titkosított tartalom (site/vault) kulcsa: csak belépett, aktív tag olvashatja.
create table public.hs_content_key (
  id int primary key default 1 check (id = 1),
  key_b64 text not null
);

-- Egyszeri telepítő kulcs az első fiókokhoz (a hs-admin edge function használja).
create table public.hs_bootstrap (
  token_hash text primary key,
  expires_at timestamptz not null,
  used_at timestamptz
);

create or replace function public.hs_my_role() returns text
language sql stable security definer set search_path = public as $$
  select p.role from hs_profiles p
  join hs_allowlist a on a.email = p.email and a.active
  where p.id = auth.uid()
$$;
create or replace function public.hs_is_member() returns boolean
language sql stable security definer set search_path = public as $$ select public.hs_my_role() is not null $$;
create or replace function public.hs_is_admin() returns boolean
language sql stable security definer set search_path = public as $$ select coalesce(public.hs_my_role() = 'superadmin', false) $$;

create or replace function public.hs_handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare a public.hs_allowlist;
begin
  select * into a from public.hs_allowlist where email = lower(new.email) and active;
  if not found then
    raise exception 'Ez az e-mail cím nincs meghívva.';
  end if;
  insert into public.hs_profiles (id, email, name, org, role)
  values (new.id, lower(new.email), a.name, a.org, a.role)
  on conflict (id) do update set email = excluded.email, name = excluded.name, org = excluded.org, role = excluded.role;
  return new;
end;
$$;
create trigger hs_on_auth_user_created after insert on auth.users
for each row execute function public.hs_handle_new_user();

create or replace function public.hs_sync_profile() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.hs_profiles set name = new.name, org = new.org, role = new.role where email = new.email;
  return new;
end;
$$;
create trigger hs_on_allowlist_update after update on public.hs_allowlist
for each row execute function public.hs_sync_profile();

-- A szerző adatai a profilból jönnek, nem a böngészőből.
create or replace function public.hs_stamp_event() returns trigger
language plpgsql security definer set search_path = public as $$
declare p public.hs_profiles;
begin
  select * into p from public.hs_profiles where id = auth.uid();
  if not found then raise exception 'Nincs jogosultság.'; end if;
  new.author_id := p.id;
  new.author := p.name;
  new.org := p.org;
  new.role := case when p.role = 'superadmin' then 'agency' else 'client' end;
  new.created_at := now();
  return new;
end;
$$;
create trigger hs_before_event_insert before insert on public.hs_events
for each row execute function public.hs_stamp_event();

alter table public.hs_allowlist enable row level security;
alter table public.hs_profiles enable row level security;
alter table public.hs_events enable row level security;
alter table public.hs_content_key enable row level security;
alter table public.hs_bootstrap enable row level security;

create policy "tagok látják a profilokat" on public.hs_profiles for select to authenticated using (public.hs_is_member());
create policy "admin látja a meghívólistát" on public.hs_allowlist for select to authenticated using (public.hs_is_admin());
create policy "tagok olvassák a kulcsot" on public.hs_content_key for select to authenticated using (public.hs_is_member());
create policy "tagok olvassák az eseményeket" on public.hs_events for select to authenticated
  using (public.hs_is_member() and (not internal or public.hs_is_admin()));
create policy "tagok írnak eseményt" on public.hs_events for insert to authenticated
  with check (
    public.hs_is_member()
    and (not internal or public.hs_is_admin())
    and (type not in ('status','caption') or public.hs_is_admin())
  );

revoke all on public.hs_bootstrap from anon, authenticated;
revoke all on public.hs_allowlist, public.hs_profiles, public.hs_events, public.hs_content_key from anon;
grant select on public.hs_profiles, public.hs_allowlist, public.hs_content_key to authenticated;
grant select, insert on public.hs_events to authenticated;
revoke execute on function public.hs_handle_new_user(), public.hs_sync_profile(), public.hs_stamp_event() from anon, authenticated, public;

alter publication supabase_realtime add table public.hs_events;

-- A segédfüggvények csak belépett felhasználónak kellenek (az RLS-hez); mindegyik csak a hívó saját szerepét adja vissza.
revoke execute on function public.hs_my_role(), public.hs_is_member(), public.hs_is_admin() from public, anon;
grant execute on function public.hs_my_role(), public.hs_is_member(), public.hs_is_admin() to authenticated;

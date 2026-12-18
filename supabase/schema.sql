-- CBA HELLO! social jóváhagyó: közös tárhely Supabase-ben
-- Futtasd le egyszer a Supabase SQL Editorban, utána írd be a projekt URL-jét és
-- az anon kulcsot a site/config.js-be (supabaseUrl, supabaseAnonKey).
--
-- A tábla közvetlenül nem olvasható és nem írható (RLS, policy nélkül).
-- Minden hozzáférés a két függvényen megy, amelyek a jelszóból képzett titkot
-- ellenőrzik. A titok: sha256('hs-sb:' || jelszó), ezt a böngésző számolja ki.
-- Jelszócsere esetén frissítsd az alábbi hs_secret értéket:
--   select encode(digest('hs-sb:' || 'ÚJ_JELSZÓ', 'sha256'), 'hex');

create extension if not exists pgcrypto;

create table if not exists public.hs_settings (
  id int primary key default 1 check (id = 1),
  secret_hash text not null
);

-- A titok kettős hash-ként tárolódik (sha256 a böngésző által küldött értékre).
-- FONTOS: futtatás előtt írd át az IDE_A_JELSZOT részt a site jelszavára.
insert into public.hs_settings (id, secret_hash)
values (1, encode(digest(encode(digest('hs-sb:' || 'IDE_A_JELSZOT', 'sha256'), 'hex'), 'sha256'), 'hex'))
on conflict (id) do update set secret_hash = excluded.secret_hash;

create table if not exists public.hs_events (
  id uuid primary key default gen_random_uuid(),
  post_id text not null,
  type text not null check (type in ('comment','approve','changes','status','caption','pin','resolve','reaction')),
  author text not null,
  org text,
  role text not null check (role in ('agency','client')),
  body text,
  data jsonb not null default '{}'::jsonb,
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists hs_events_post_idx on public.hs_events (post_id, created_at);

alter table public.hs_settings enable row level security;
alter table public.hs_events enable row level security;

create or replace function public.hs_check(p_secret text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from hs_settings
    where secret_hash = encode(digest(p_secret, 'sha256'), 'hex')
  );
$$;

create or replace function public.hs_list_events(p_secret text, p_since timestamptz default null)
returns setof public.hs_events
language plpgsql stable security definer set search_path = public as $$
begin
  if not hs_check(p_secret) then raise exception 'unauthorized'; end if;
  return query
    select * from hs_events
    where p_since is null or created_at > p_since
    order by created_at asc;
end;
$$;

create or replace function public.hs_add_event(p_secret text, p_event jsonb)
returns public.hs_events
language plpgsql volatile security definer set search_path = public as $$
declare r hs_events;
begin
  if not hs_check(p_secret) then raise exception 'unauthorized'; end if;
  insert into hs_events (id, post_id, type, author, org, role, body, data, internal)
  values (
    coalesce((p_event->>'id')::uuid, gen_random_uuid()),
    p_event->>'post_id',
    p_event->>'type',
    left(coalesce(p_event->>'author', 'ismeretlen'), 80),
    left(p_event->>'org', 80),
    coalesce(p_event->>'role', 'client'),
    left(p_event->>'body', 8000),
    coalesce(p_event->'data', '{}'::jsonb),
    coalesce((p_event->>'internal')::boolean, false)
  )
  on conflict (id) do nothing
  returning * into r;
  return r;
end;
$$;

revoke all on public.hs_events, public.hs_settings from anon, authenticated;
grant execute on function public.hs_list_events(text, timestamptz) to anon;
grant execute on function public.hs_add_event(text, jsonb) to anon;

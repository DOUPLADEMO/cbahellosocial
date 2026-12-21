-- Stratégia: az admin mindent lát, az ügyfél csak a következő naptári hónapot.
create table if not exists public.hs_strategy (
  month text primary key,          -- 'YYYY-MM' vagy '_general'
  data jsonb not null,
  sort int not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.hs_strategy enable row level security;
revoke all on public.hs_strategy from anon;
grant select on public.hs_strategy to authenticated;

create or replace function public.hs_next_month() returns text
language sql stable set search_path = public as $$
  select to_char(date_trunc('month', now() at time zone 'Europe/Budapest') + interval '1 month', 'YYYY-MM')
$$;

drop policy if exists "stratégia olvasása" on public.hs_strategy;
create policy "stratégia olvasása" on public.hs_strategy for select to authenticated
  using (public.hs_is_admin() or (public.hs_is_member() and month = public.hs_next_month()));

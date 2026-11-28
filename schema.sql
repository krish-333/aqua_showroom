create table if not exists public.orders (
 id text primary key,
 customer jsonb not null,
 items jsonb not null,
 total integer not null check (total > 0),
 status text not null check (status = 'DEMO_CONFIRMED'),
 created_at timestamptz not null default now()
);
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant insert, select on public.orders to service_role;

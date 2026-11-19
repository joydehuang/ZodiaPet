create table if not exists public.portrait_orders (
  id uuid primary key,
  access_hash text not null,
  product text not null check (product in ('hd', 'print')),
  style text not null check (style in ('royal', 'memorial')),
  source_asset text not null,
  creem_product_id text not null,
  creem_test_mode boolean not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.portrait_orders enable row level security;
alter table public.portrait_orders drop constraint if exists portrait_orders_style_check;
alter table public.portrait_orders add constraint portrait_orders_style_check
  check (style in ('royal', 'oil', 'renaissance', 'memorial', 'watercolor', 'aria'));
alter table public.portrait_orders
  add column if not exists delivery_assets jsonb,
  add column if not exists delivery_lease uuid,
  add column if not exists delivery_lease_until timestamptz;
revoke all on public.portrait_orders from anon, authenticated;
grant select, insert, update on public.portrait_orders to service_role;

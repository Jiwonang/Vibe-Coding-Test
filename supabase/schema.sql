create extension if not exists "pgcrypto";

create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null,
  brand_name text not null,
  product_name text not null,
  barcode_number text not null,
  image_url text not null,
  expires_at date not null,
  status text not null default 'active' check (status in ('active', 'used', 'expired')),
  ai_confidence jsonb null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null,
  coupon_id uuid references public.coupons(id) on delete cascade,
  type text not null default 'expiry_reminder',
  scheduled_at timestamptz not null,
  sent_at timestamptz null
);

create index if not exists coupons_expires_at_idx on public.coupons(expires_at);
create index if not exists coupons_status_idx on public.coupons(status);

alter table public.coupons enable row level security;
alter table public.notifications enable row level security;

create policy "service role manages coupons"
on public.coupons
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "service role manages notifications"
on public.notifications
for all
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

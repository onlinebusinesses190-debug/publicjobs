create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  phone_number text not null,
  status text not null default 'pending'
    check (status in ('active', 'pending', 'cancelled', 'failed')),
  created_at timestamptz not null default timezone('utc', now()),
  checkout_request_id text,
  merchant_request_id text
);

alter table public.subscriptions
  add column if not exists safaricom_response text;

create index if not exists subscriptions_user_id_idx
  on public.subscriptions (user_id);

create index if not exists subscriptions_status_idx
  on public.subscriptions (status);

alter table public.subscriptions enable row level security;

grant usage on schema public to service_role, authenticated;
grant select, insert, update, delete on table public.subscriptions to service_role;
grant select on table public.subscriptions to authenticated;

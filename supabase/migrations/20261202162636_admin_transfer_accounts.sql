create table public.admin_transfer_accounts (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(btrim(label)) between 1 and 80),
  holder text not null check (char_length(btrim(holder)) between 1 and 120),
  bank text not null check (char_length(btrim(bank)) between 1 and 80),
  account_type text not null check (char_length(btrim(account_type)) between 1 and 60),
  account_number text not null check (char_length(btrim(account_number)) between 1 and 60),
  rut text not null check (char_length(btrim(rut)) between 1 and 24),
  email text not null default '' check (char_length(email) <= 254 and (email = '' or email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  active boolean not null default true,
  revision uuid not null default gen_random_uuid()
);

alter table public.admin_transfer_accounts enable row level security;
revoke all on public.admin_transfer_accounts from public, anon, authenticated;
grant select, insert, update on public.admin_transfer_accounts to authenticated;

create policy admin_transfer_accounts_admin_only on public.admin_transfer_accounts
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

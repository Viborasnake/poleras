alter table public.admin_transfer_accounts
  add column is_default boolean not null default false,
  add constraint admin_transfer_accounts_default_is_active check (not is_default or active);

create unique index admin_transfer_accounts_one_default
  on public.admin_transfer_accounts (is_default) where is_default;

grant select on public.admin_transfer_accounts to service_role;

create function public.set_default_transfer_account(account_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if (select public.is_admin()) is not true then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('admin_transfer_accounts.default'));

  update public.admin_transfer_accounts
  set is_default = false, revision = pg_catalog.gen_random_uuid()
  where is_default and id <> account_id;

  update public.admin_transfer_accounts
  set is_default = true, revision = pg_catalog.gen_random_uuid()
  where id = account_id and active and not is_default;

  if not found and not exists (
    select 1 from public.admin_transfer_accounts where id = account_id and is_default
  ) then
    raise exception 'Active transfer account required' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.set_default_transfer_account(uuid) from public, anon, authenticated;
grant execute on function public.set_default_transfer_account(uuid) to authenticated;

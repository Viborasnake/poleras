-- Direct browser sessions retain read access. Protected writes go through the
-- Edge Function after password and authenticator verification.
revoke insert, update, delete, truncate on public.admin_transfer_accounts from public, anon, authenticated;
drop policy admin_transfer_accounts_admin_only on public.admin_transfer_accounts;
create policy admin_transfer_accounts_admin_read on public.admin_transfer_accounts
  for select to authenticated using ((select public.is_admin()));
grant select, insert, update, delete on public.admin_transfer_accounts to service_role;
drop function public.set_default_transfer_account(uuid);

revoke insert, update, delete, truncate on public.storefront_settings from public, anon, authenticated;
grant update (storefront_layout, hero_catalog_design_ids, quality_review_fee_clp,
  front_large_clp, front_pocket_clp, back_large_clp, arm_clp, updated_at)
  on public.storefront_settings to authenticated;
grant select, update on public.storefront_settings to service_role;

revoke insert, update, delete, truncate on public.admin_notification_settings from public, anon, authenticated;
drop policy admin_notification_settings_update on public.admin_notification_settings;
grant select, update on public.admin_notification_settings to service_role;

create function public.mutate_admin_transfer_account(
  operation text, account_id uuid, expected_revision uuid, account_details jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  target public.admin_transfer_accounts%rowtype;
  details public.admin_transfer_accounts%rowtype;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('admin_transfer_accounts.default'));

  if operation = 'create' then
    details := pg_catalog.jsonb_populate_record(null::public.admin_transfer_accounts, account_details);
    insert into public.admin_transfer_accounts (label, holder, bank, account_type, account_number, rut, email, active)
    values (details.label, details.holder, details.bank, details.account_type, details.account_number, details.rut, details.email, details.active)
    returning id into account_id;
    return account_id;
  end if;

  select * into target from public.admin_transfer_accounts where id = account_id;
  if not found or target.revision is distinct from expected_revision then
    raise exception 'Transfer account changed' using errcode = 'PT409';
  end if;

  case operation
    when 'update' then
      details := pg_catalog.jsonb_populate_record(null::public.admin_transfer_accounts, account_details);
      if target.is_default and not details.active then
        raise exception 'Default transfer account must stay active' using errcode = 'PT409';
      end if;
      update public.admin_transfer_accounts
      set label = details.label, holder = details.holder, bank = details.bank, account_type = details.account_type,
          account_number = details.account_number, rut = details.rut, email = details.email, active = details.active,
          revision = pg_catalog.gen_random_uuid()
      where id = account_id;
    when 'set-default' then
      if not target.active then
        raise exception 'Active transfer account required' using errcode = 'PT409';
      end if;
      if not target.is_default then
        update public.admin_transfer_accounts set is_default = false, revision = pg_catalog.gen_random_uuid() where is_default;
        update public.admin_transfer_accounts set is_default = true, revision = pg_catalog.gen_random_uuid() where id = account_id;
      end if;
    when 'delete' then
      if target.is_default then
        raise exception 'Default transfer account cannot be deleted' using errcode = 'PT409';
      end if;
      delete from public.admin_transfer_accounts where id = account_id;
    else
      raise exception 'Unknown transfer account operation' using errcode = '22023';
  end case;
  return account_id;
end;
$$;

revoke execute on function public.mutate_admin_transfer_account(text, uuid, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.mutate_admin_transfer_account(text, uuid, uuid, jsonb) to service_role;

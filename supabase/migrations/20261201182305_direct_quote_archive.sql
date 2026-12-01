alter table public.direct_quotes add column archived_at timestamptz;

create function direct_quote_private.set_archive(p_id uuid, p_archive boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  actor_id uuid := auth.uid();
  archived_at timestamptz;
begin
  if actor_id is null or public.is_admin() is not true then
    raise exception 'Se requieren permisos de administración.' using errcode = '42501';
  end if;

  update public.direct_quotes as quote
    set archived_at = case when p_archive then now() end, updated_at = now()
    where quote.id = p_id and quote.deleted_at is null
      and (quote.archived_at is null) = p_archive
    returning quote.archived_at into archived_at;

  if found then
    insert into public.direct_quote_events (quote_id, event, actor)
      values (p_id, case when p_archive then 'archived' else 'restored' end, actor_id);
  else
    select quote.archived_at into archived_at from public.direct_quotes as quote
      where quote.id = p_id and quote.deleted_at is null;
    if not found then raise exception 'La cotización ya no está disponible.'; end if;
  end if;

  return jsonb_build_object('archived_at', archived_at);
end;
$$;

revoke execute on function direct_quote_private.set_archive(uuid,boolean) from public, anon, authenticated;
grant execute on function direct_quote_private.set_archive(uuid,boolean) to authenticated;

create function public.set_direct_quote_archive(p_id uuid, p_archive boolean)
returns jsonb language sql security invoker set search_path = '' as $$
  select direct_quote_private.set_archive(p_id, p_archive);
$$;

revoke execute on function public.set_direct_quote_archive(uuid,boolean) from public, anon, authenticated;
grant execute on function public.set_direct_quote_archive(uuid,boolean) to authenticated;

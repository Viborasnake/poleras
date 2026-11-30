alter table public.direct_quotes
  add column order_id bigint references public.orders(id) on delete set null;
create unique index direct_quotes_order_id on public.direct_quotes (order_id) where order_id is not null;

-- Quoted production runs can exceed the storefront limit per item.
alter table public.order_items add column direct_quote_line boolean not null default false;
alter table public.order_items drop constraint order_items_quantity_check;
alter table public.order_items add constraint order_items_quantity_check
  check (quantity >= 1 and (quantity <= 20 or direct_quote_line));

create function direct_quote_private.accept_into_order(p_id uuid, p_revision_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  quote public.direct_quotes%rowtype;
  revision public.direct_quote_revisions%rowtype;
  document jsonb;
  gross_subtotal numeric;
  order_total numeric;
  new_order_id bigint;
  was_accepted boolean;
  actor_id uuid := auth.uid();
begin
  if actor_id is null or public.is_admin() is not true then
    raise exception 'Se requieren permisos de administración.' using errcode = '42501';
  end if;

  -- Serialize acceptance with publication, revocation and another acceptance.
  select * into quote from public.direct_quotes where id = p_id and deleted_at is null for update;
  if not found then raise exception 'La cotización ya no está disponible.'; end if;
  if quote.order_id is not null then
    return jsonb_build_object('id', quote.id, 'number', quote.number, 'version', quote.version,
      'status', quote.status, 'order_id', quote.order_id);
  end if;

  was_accepted := quote.status = 'accepted';
  if not was_accepted and quote.status not in ('sent', 'viewed') then
    raise exception 'Solo se puede aceptar una cotización compartida y vigente.';
  end if;
  select * into revision
    from public.direct_quote_revisions
    where quote_id = quote.id and (was_accepted or revoked_at is null)
    order by created_at desc limit 1;
  if not found then raise exception 'La cotización requiere una versión compartida.'; end if;
  if not was_accepted and revision.due_date < (now() at time zone 'America/Santiago')::date then
    raise exception 'La cotización venció. Publica una versión vigente antes de aceptarla.';
  end if;
  if p_revision_id is not null and p_revision_id is distinct from revision.id then
    raise exception 'La versión compartida cambió. Vuelve a abrir el historial antes de aceptar.';
  end if;

  document := revision.document;
  order_total := (document ->> 'total')::numeric;
  gross_subtotal := (document ->> 'subtotal')::numeric;
  if (document ->> 'taxApplied')::boolean then
    gross_subtotal := gross_subtotal + round(gross_subtotal * 0.19);
  end if;
  if gross_subtotal > 2147483647 or exists (
    select 1 from jsonb_array_elements(document -> 'lines') line
    where (line ->> 'quantity')::numeric > 2147483647
  ) then
    raise exception 'La cantidad o el monto supera la capacidad del pedido.';
  end if;

  insert into public.orders (source, status, subtotal_clp, discount_clp, total_clp, shipping_address,
    request_details, price_snapshot, submitted_at)
  values ('manual', 'submitted', gross_subtotal::integer, (gross_subtotal - order_total)::integer,
    order_total::integer, jsonb_build_object('customer', jsonb_build_object(
      'first_name', document #>> '{client,name}', 'rut', document #>> '{client,rut}',
      'email', document #>> '{client,email}', 'phone', document #>> '{client,phone}'
    )), document ->> 'description', jsonb_build_object(
      'manual', true, 'on_hold', true, 'direct_quote', jsonb_build_object(
        'id', quote.id, 'revision_id', revision.id, 'code', document ->> 'code',
        'terms', document -> 'terms', 'tax_clp', document -> 'tax', 'tax_applied', document -> 'taxApplied'
      )
    ), now()) returning id into new_order_id;

  -- Orders store VAT-inclusive unit prices. Round the cumulative tax and
  -- allocate each line to up to two integer unit prices to preserve its total.
  with lines as (
    select x.line, x.ord, (x.line ->> 'quantity')::integer as quantity,
      (x.line ->> 'total')::numeric as net,
      sum((x.line ->> 'total')::numeric) over (order by x.ord) as running_net
    from jsonb_array_elements(document -> 'lines') with ordinality as x(line, ord)
  ), priced as (
    select *, (net + case when (document ->> 'taxApplied')::boolean then
      round(running_net * 0.19) - round((running_net - net) * 0.19)
      else 0 end)::integer as gross
    from lines
  )
  insert into public.order_items (order_id, name_snapshot, print_sides, quantity,
    unit_price_clp, line_total_clp, direct_quote_line)
  select new_order_id, concat_ws(' · ', priced.line ->> 'name', nullif(priced.line ->> 'detail', '')),
    'front', band.quantity, band.unit_price, band.quantity * band.unit_price, true
  from priced
  cross join lateral (values
    (priced.quantity - priced.gross % priced.quantity, priced.gross / priced.quantity, 0),
    (priced.gross % priced.quantity,
      priced.gross / priced.quantity + case when priced.gross % priced.quantity > 0 then 1 else 0 end, 1)
  ) as band(quantity, unit_price, position)
  where band.quantity > 0
  order by priced.ord, band.position;

  insert into public.order_status_history (order_id, status, note)
    values (new_order_id, 'submitted', 'Pedido ingresado desde la cotización ' || (document ->> 'code') || '.');
  update public.direct_quotes set status = 'accepted', order_id = new_order_id, updated_at = now()
    where id = quote.id returning * into quote;
  if not was_accepted then
    insert into public.direct_quote_events (quote_id, revision_id, event, note, actor)
      values (quote.id, revision.id, 'status', 'accepted', actor_id);
  end if;
  insert into public.direct_quote_events (quote_id, revision_id, event, note, actor)
    values (quote.id, revision.id, 'order_created', 'Pedido #' || new_order_id, actor_id);
  return jsonb_build_object('id', quote.id, 'number', quote.number, 'version', quote.version,
    'status', quote.status, 'order_id', quote.order_id);
end;
$$;

revoke execute on function direct_quote_private.accept_into_order(uuid,uuid) from public, anon, authenticated;
grant execute on function direct_quote_private.accept_into_order(uuid,uuid) to authenticated;

create or replace function public.manage_direct_quote(
  p_action text, p_id uuid, p_version bigint default null, p_working jsonb default null,
  p_document jsonb default null, p_value text default null
) returns jsonb language sql security invoker set search_path = '' as $$
  select case when p_action = 'status' and p_value = 'accepted'
    then direct_quote_private.accept_into_order(p_id, (p_document ->> 'revisionId')::uuid)
    else direct_quote_private.manage(p_action, p_id, p_version, p_working, p_document, p_value)
  end;
$$;

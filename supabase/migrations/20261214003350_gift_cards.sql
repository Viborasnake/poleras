create table public.gift_purchases (
  id uuid primary key default gen_random_uuid(),
  receipt_hash text not null unique,
  buyer_email text not null,
  lines jsonb not null check (jsonb_typeof(lines) = 'array' and jsonb_array_length(lines) between 1 and 4),
  total_clp integer not null check (total_clp > 0),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'cancelled', 'refunded', 'partially_refunded', 'charged_back', 'in_mediation')),
  preference_id text,
  checkout_url text,
  preference_started_at timestamptz,
  provider_payment_id text unique,
  provider_updated_at timestamptz,
  buyer_email_sent_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.gift_purchase_coupons (
  purchase_id uuid not null references public.gift_purchases(id),
  position smallint not null check (position between 1 and 4),
  coupon_id bigint not null unique references public.coupons(id),
  email_sent_at timestamptz,
  primary key (purchase_id, position)
);

alter table public.gift_purchases enable row level security;
alter table public.gift_purchase_coupons enable row level security;
revoke all on public.gift_purchases, public.gift_purchase_coupons from public, anon, authenticated;
grant select, insert, update on public.gift_purchases, public.gift_purchase_coupons to service_role;
grant select, insert, update on public.coupons, public.coupon_redemptions to service_role;
grant usage, select on sequence public.coupons_id_seq, public.coupon_redemptions_id_seq to service_role;

create function public.record_gift_payment(
  p_purchase_id uuid, p_payment_id text, p_total integer, p_status text, p_updated_at timestamptz
) returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  purchase public.gift_purchases%rowtype;
  gift record;
  new_coupon_id bigint;
begin
  select * into purchase from public.gift_purchases where id = p_purchase_id for update;
  if not found or purchase.total_clp <> p_total then return false; end if;
  if purchase.status in ('approved', 'refunded', 'partially_refunded', 'charged_back', 'in_mediation')
     and (purchase.provider_payment_id <> p_payment_id or p_status in ('pending', 'rejected', 'cancelled')) then
    return true;
  end if;
  if purchase.provider_payment_id = p_payment_id and p_updated_at < purchase.provider_updated_at then
    return true;
  end if;
  if purchase.provider_payment_id = p_payment_id and purchase.status = p_status
     and purchase.provider_updated_at = p_updated_at then return true; end if;

  update public.gift_purchases
  set status = p_status, provider_payment_id = p_payment_id, provider_updated_at = p_updated_at
  where id = p_purchase_id;

  if p_status = 'approved' then
    for gift in select value as line, ordinality as position from jsonb_array_elements(purchase.lines) with ordinality loop
      if not exists (select 1 from public.gift_purchase_coupons where purchase_id = p_purchase_id and position = gift.position) then
        insert into public.coupons (code, description, kind, value, max_uses)
        values ('REGALO-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 24)),
                'Gift card Droska · ' || (gift.line ->> 'name'), 'fixed', (gift.line ->> 'value')::integer, 1)
        returning id into new_coupon_id;
        insert into public.gift_purchase_coupons (purchase_id, position, coupon_id)
        values (p_purchase_id, gift.position, new_coupon_id);
      end if;
    end loop;
  end if;

  if p_status is distinct from purchase.status and p_status in ('approved', 'refunded', 'partially_refunded', 'charged_back', 'in_mediation') then
    update public.coupons set active = (p_status = 'approved'), updated_at = now()
    where id in (select coupon_id from public.gift_purchase_coupons where purchase_id = p_purchase_id)
      and active is distinct from (p_status = 'approved');

    -- La confirmación administrativa toma primero el pedido y luego el pago.
    perform orders.id
    from public.orders orders
    join public.coupon_redemptions redemption on redemption.order_id = orders.id
    join public.gift_purchase_coupons gift_coupon on gift_coupon.coupon_id = redemption.coupon_id
    where gift_coupon.purchase_id = p_purchase_id
    order by orders.id
    for update of orders;

    update public.payments set status = p_status where provider = 'gift_card' and order_id in (
      select redemption.order_id from public.coupon_redemptions redemption
      join public.gift_purchase_coupons gift_coupon on gift_coupon.coupon_id = redemption.coupon_id
      where gift_coupon.purchase_id = p_purchase_id
    );
    if p_status <> 'approved' then
      update public.orders set status = case when status = 'paid' then 'submitted' else status end,
        payment_confirmed_at = null, payment_confirmed_by = null, updated_at = now()
      where id in (
        select redemption.order_id from public.coupon_redemptions redemption
        join public.gift_purchase_coupons gift_coupon on gift_coupon.coupon_id = redemption.coupon_id
        where gift_coupon.purchase_id = p_purchase_id
      );
      insert into public.order_status_history (order_id, status, note)
      select orders.id, orders.status, 'Mercado Pago informó una incidencia en el pago de la gift card. Detener y revisar el pedido.'
      from public.orders orders join public.coupon_redemptions redemption on redemption.order_id = orders.id
      join public.gift_purchase_coupons gift_coupon on gift_coupon.coupon_id = redemption.coupon_id
      where gift_coupon.purchase_id = p_purchase_id;
    end if;
  end if;
  return true;
end;
$$;

create function public.redeem_gift_coupon(
  p_code text, p_user_id uuid, p_item jsonb, p_customer jsonb, p_price_snapshot jsonb, p_model text, p_order_details jsonb
) returns bigint language plpgsql security invoker set search_path = '' as $$
declare
  purchase_id_found uuid;
  gift_purchase public.gift_purchases%rowtype;
  gift_line jsonb;
  destination jsonb;
  gift_coupon public.coupons%rowtype;
  gift_position smallint;
  order_id_new bigint;
  subtotal integer := (p_item ->> 'unit_price_clp')::integer;
  shipping integer;
begin
  select link.position, link.purchase_id into gift_position, purchase_id_found
  from public.gift_purchase_coupons link join public.coupons coupon on coupon.id = link.coupon_id
  where coupon.code = p_code;
  if not found then return null; end if;

  -- El webhook y el canje bloquean la compra antes que el cupón.
  select * into gift_purchase from public.gift_purchases where id = purchase_id_found for update;
  select * into gift_coupon from public.coupons where code = p_code for update;
  select redemption.order_id into order_id_new
  from public.coupon_redemptions redemption join public.orders orders on orders.id = redemption.order_id
  where redemption.coupon_id = gift_coupon.id and orders.user_id = p_user_id;
  if found then return order_id_new; end if;

  gift_line := gift_purchase.lines -> (gift_position - 1);
  if gift_purchase.status <> 'approved' or not gift_coupon.active or gift_coupon.used_count <> 0
     or (gift_line ->> 'model') is distinct from p_model
     or (p_item ->> 'quantity') is distinct from '1'
     or subtotal is null or subtotal <= 0 or subtotal > least(gift_coupon.value, (gift_line ->> 'value')::integer) then
    return null;
  end if;
  shipping := (gift_line ->> 'shipping')::integer;
  destination := gift_line -> 'destination';

  insert into public.orders (user_id, status, source, coupon_code, subtotal_clp, shipping_clp,
                             discount_clp, total_clp, price_snapshot, shipping_address, submitted_at, request_details, request_references)
  values (p_user_id, 'submitted', 'online', p_code, subtotal, shipping, subtotal + shipping, 0,
          p_price_snapshot || jsonb_build_object('provider', 'gift_card', 'shipping_quote_clp', shipping, 'gift_purchase_id', purchase_id_found),
          jsonb_build_object('fulfillment', 'delivery', 'customer', p_customer,
            'region', destination -> 'region', 'commune', destination -> 'commune', 'address', destination -> 'address',
            'address_extra', destination -> 'addressExtra', 'delivery_notes', destination -> 'notes',
            'gift_recipient', jsonb_build_object('name', destination -> 'recipientName', 'phone', destination -> 'recipientPhone')), now(),
          p_order_details ->> 'request_details', coalesce(p_order_details -> 'request_references', '[]'::jsonb))
  returning id into order_id_new;

  insert into public.order_items (order_id, product_variant_id, catalog_design_id, catalog_artwork_path, name_snapshot,
                                  sku_snapshot, color_hex, quality_review, print_sides, print_configuration,
                                  front_design_path, back_design_path, quantity, unit_price_clp, line_total_clp)
  select order_id_new, item.product_variant_id, item.catalog_design_id, item.catalog_artwork_path, item.name_snapshot,
         item.sku_snapshot, item.color_hex, coalesce(item.quality_review, false), item.print_sides, coalesce(item.print_configuration, '{}'::jsonb),
         item.front_design_path, item.back_design_path, 1, subtotal, subtotal
  from jsonb_populate_record(null::public.order_items, p_item) item;

  insert into public.coupon_redemptions (coupon_id, order_id, amount_clp)
  values (gift_coupon.id, order_id_new, subtotal + shipping);
  update public.coupons set used_count = 1, updated_at = now() where id = gift_coupon.id;
  insert into public.payments (order_id, provider, provider_reference, kind, status, amount_clp, confirmed_at)
  values (order_id_new, 'gift_card', p_code, 'full', 'approved', 0, now());
  insert into public.order_status_history (order_id, status, note)
  values (order_id_new, 'submitted', 'Gift card canjeada con despacho prepagado. Pedido listo para revisión.');
  return order_id_new;
end;
$$;

revoke execute on function public.record_gift_payment(uuid, text, integer, text, timestamptz) from public, anon, authenticated;
grant execute on function public.record_gift_payment(uuid, text, integer, text, timestamptz) to service_role;
revoke execute on function public.redeem_gift_coupon(text, uuid, jsonb, jsonb, jsonb, text, jsonb) from public, anon, authenticated;
grant execute on function public.redeem_gift_coupon(text, uuid, jsonb, jsonb, jsonb, text, jsonb) to service_role;

-- Reconoce el canje prepagado sin duplicar el registro de cobro.
create or replace function public.confirm_order_payment(
  p_order_id bigint,
  p_actor uuid,
  p_total_clp integer
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_order public.orders%rowtype;
  recorded_payment public.payments%rowtype;
  payment_at timestamptz := now();
  has_transfer_instructions boolean;
begin
  select * into current_order
  from public.orders
  where id = p_order_id
  for update;

  if not found or p_actor is null then
    raise exception 'No pudimos confirmar el pago del pedido.';
  end if;
  if current_order.archived_at is not null
      or current_order.status not in ('submitted', 'quoted', 'awaiting_deposit', 'paid') then
    raise exception 'Este pedido ya no admite confirmar el pago desde aquí.';
  end if;
  if current_order.edit_pending_approval then
    raise exception 'Primero revisa los cambios pendientes del pedido.';
  end if;
  if current_order.payment_confirmed_at is not null and current_order.payment_confirmed_by is not null then
    raise exception 'Este pago ya fue confirmado por administración.';
  end if;
  if current_order.total_clp is distinct from p_total_clp
      or (current_order.status = 'quoted' and current_order.request_type = 'creative'
        and (current_order.quoted_total_clp is distinct from current_order.total_clp or current_order.total_clp <= 0)) then
    raise exception 'El total del pedido cambió o la cotización está incompleta. Recarga el pedido y revisa el monto.';
  end if;

  perform id from public.payments where order_id = p_order_id order by id for update;
  if exists (
    select 1 from public.payments
    where order_id = p_order_id and status in ('refunded', 'partially_refunded', 'charged_back', 'in_mediation')
  ) then
    raise exception 'Este pago tiene una incidencia. Resuélvela antes de confirmar.';
  end if;
  has_transfer_instructions := coalesce(jsonb_typeof(current_order.payment_instructions -> 'transfer') = 'object', false);

  if not exists (
    select 1 from public.payments
    where order_id = p_order_id and provider in ('mercado_pago', 'gift_card') and status = 'approved'
  ) then
    select * into recorded_payment
    from public.payments
    where order_id = p_order_id and provider in ('transferencia_bancaria', 'manual') and status in ('pending', 'approved')
    order by (provider = 'transferencia_bancaria') desc, created_at desc, id desc
    limit 1;

    if recorded_payment.id is not null then
      update public.payments set status = 'approved', confirmed_at = payment_at
      where id = recorded_payment.id and status = 'pending';
    elsif not has_transfer_instructions and exists (
      select 1 from public.payments where order_id = p_order_id and provider = 'mercado_pago'
    ) then
      raise exception 'Mercado Pago todavía no aprobó este cobro. Espera la confirmación o pide al cliente que reintente el pago.';
    else
      insert into public.payments (order_id, provider, kind, status, amount_clp, confirmed_at)
      values (
        p_order_id, case when has_transfer_instructions then 'transferencia_bancaria' else 'manual' end,
        'full', 'approved', current_order.total_clp, payment_at
      );
    end if;
  end if;

  update public.orders
  set status = 'paid', payment_confirmed_at = payment_at,
      payment_confirmed_by = p_actor, updated_at = payment_at
  where id = p_order_id;

  if current_order.status = 'paid' then
    insert into public.order_status_history (order_id, status, note)
    values (p_order_id, 'paid', 'Pago confirmado manualmente por administración.');
  end if;

  return payment_at;
end;
$$;

revoke all on function public.confirm_order_payment(bigint, uuid, integer) from public, anon, authenticated;
grant execute on function public.confirm_order_payment(bigint, uuid, integer) to service_role;

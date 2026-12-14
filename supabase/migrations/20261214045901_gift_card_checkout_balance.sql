create function public.prepare_gift_checkout(
  p_code text, p_user_id uuid, p_items jsonb, p_address jsonb, p_shipping integer,
  p_expected_total integer, p_price_snapshot jsonb, p_model text, p_order_details jsonb, p_fingerprint text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  gift_purchase public.gift_purchases%rowtype;
  gift_link public.gift_purchase_coupons%rowtype;
  gift_coupon public.coupons%rowtype;
  existing public.orders%rowtype;
  balance_payment public.payments%rowtype;
  gift_line jsonb;
  original_address jsonb;
  shipping integer;
  discount integer;
  balance integer;
  case_source text;
  subtotal integer;
  stored_value integer;
  new_order_id bigint;
begin
  select link.* into gift_link
  from public.gift_purchase_coupons link join public.coupons coupon on coupon.id = link.coupon_id
  where coupon.code = p_code;
  if not found then return jsonb_build_object('status', 'unavailable'); end if;

  select * into gift_purchase from public.gift_purchases where id = gift_link.purchase_id for update;
  select * into gift_coupon from public.coupons where id = gift_link.coupon_id for update;
  gift_line := gift_purchase.lines -> (gift_link.position - 1);
  select sum(item.line_total_clp)::integer into subtotal
  from jsonb_populate_recordset(null::public.order_items, p_items) item;
  if gift_purchase.status <> 'approved' or not gift_coupon.active or p_user_id is null
     or subtotal is null or subtotal <= 0 or p_shipping is null or p_shipping < 0 or p_fingerprint is null then
    return jsonb_build_object('status', 'unavailable');
  end if;

  shipping := p_shipping;
  stored_value := least(gift_coupon.value, (gift_line ->> 'value')::integer);
  if (gift_line ->> 'kind') is distinct from 'amount' then
    if (gift_line ->> 'model') is distinct from p_model or jsonb_array_length(p_items) <> 1
       or (p_items -> 0 ->> 'quantity') is distinct from '1'
       or (p_address ->> 'fulfillment') is distinct from 'delivery' then
      return jsonb_build_object('status', 'unavailable');
    end if;
    shipping := (gift_line ->> 'shipping')::integer;
    original_address := gift_line -> 'destination';
    p_address := p_address || jsonb_build_object(
      'region', original_address -> 'region', 'commune', original_address -> 'commune',
      'address', original_address -> 'address', 'address_extra', original_address -> 'addressExtra',
      'delivery_notes', original_address -> 'notes', 'gift_recipient', jsonb_build_object(
        'name', original_address -> 'recipientName', 'phone', original_address -> 'recipientPhone'));
  end if;
  discount := case when gift_line ->> 'kind' = 'amount' then least(subtotal, stored_value) + least(shipping, (gift_line ->> 'shipping')::integer)
    else least(subtotal + shipping, stored_value + shipping) end;
  balance := subtotal + shipping - discount;
  if balance is distinct from p_expected_total then return jsonb_build_object('status', 'price_changed'); end if;

  select orders.* into existing
  from public.coupon_redemptions redemption join public.orders orders on orders.id = redemption.order_id
  where redemption.coupon_id = gift_coupon.id for update of orders;
  if found then
    if existing.user_id is distinct from p_user_id or existing.archived_at is not null
       or coalesce(existing.price_snapshot ->> 'gift_checkout_fingerprint', '') <> p_fingerprint
       or existing.total_clp <> balance then
      return jsonb_build_object('status', 'unavailable');
    end if;
    if balance = 0 then return jsonb_build_object('status', 'complete', 'orderId', existing.id, 'total', balance); end if;
    select * into balance_payment from public.payments where order_id = existing.id and provider = 'mercado_pago';
    if balance_payment.status = 'approved' then
      return jsonb_build_object('status', 'paid', 'orderId', existing.id, 'total', balance);
    end if;
    if balance_payment.status = 'pending' and balance_payment.provider_payment_id is not null then
      return jsonb_build_object('status', 'pending', 'orderId', existing.id, 'total', balance);
    end if;
    if existing.status not in ('draft', 'submitted') or balance_payment.id is null
       or balance_payment.status not in ('pending', 'rejected', 'cancelled') then
      return jsonb_build_object('status', 'unavailable');
    end if;
    return jsonb_build_object('status', 'balance', 'orderId', existing.id, 'total', balance,
      'preferenceId', balance_payment.provider_preference_id, 'initPoint', existing.price_snapshot ->> 'mp_checkout_url');
  end if;
  if gift_coupon.used_count <> 0 then return jsonb_build_object('status', 'unavailable'); end if;

  case_source := case when balance > 0 then 'mercado_pago' else 'gift_card' end;
  insert into public.orders (user_id, status, source, coupon_code, subtotal_clp, shipping_clp,
                             discount_clp, total_clp, price_snapshot, shipping_address, submitted_at, request_details, request_references)
  values (p_user_id, case when balance > 0 then 'draft' else 'submitted' end, 'online', p_code,
          subtotal, shipping, discount, balance,
          p_price_snapshot || jsonb_build_object('provider', case_source, 'shipping_quote_clp', shipping,
            'gift_purchase_id', gift_purchase.id, 'gift_checkout_fingerprint', p_fingerprint, 'gift_card_redemption', true),
          p_address, case when balance = 0 then now() end, p_order_details ->> 'request_details',
          coalesce(p_order_details -> 'request_references', '[]'::jsonb))
  returning id into new_order_id;

  insert into public.order_items (order_id, product_variant_id, catalog_design_id, catalog_artwork_path, name_snapshot,
                                  sku_snapshot, color_hex, quality_review, print_sides, print_configuration,
                                  front_design_path, back_design_path, quantity, unit_price_clp, line_total_clp)
  select new_order_id, item.product_variant_id, item.catalog_design_id, item.catalog_artwork_path, item.name_snapshot,
         item.sku_snapshot, item.color_hex, coalesce(item.quality_review, false), item.print_sides, coalesce(item.print_configuration, '{}'::jsonb),
         item.front_design_path, item.back_design_path, item.quantity, item.unit_price_clp, item.line_total_clp
  from jsonb_populate_recordset(null::public.order_items, p_items) item;

  insert into public.coupon_redemptions (coupon_id, order_id, amount_clp) values (gift_coupon.id, new_order_id, discount);
  update public.coupons set used_count = 1, updated_at = now() where id = gift_coupon.id;
  insert into public.payments (order_id, provider, provider_reference, kind, status, amount_clp, confirmed_at)
  values (new_order_id, 'gift_card', p_code, 'full', case when balance = 0 then 'approved' else 'pending' end,
          0, case when balance = 0 then now() end);
  if balance = 0 then
    insert into public.order_status_history (order_id, status, note)
    values (new_order_id, 'submitted', 'Gift card canjeada. El pedido quedó cubierto y está listo para revisión.');
    return jsonb_build_object('status', 'complete', 'orderId', new_order_id, 'total', 0);
  end if;
  insert into public.payments (order_id, provider, provider_reference, kind, status, amount_clp)
  values (new_order_id, 'mercado_pago', 'DROSKA-' || new_order_id, 'full', 'pending', balance);
  return jsonb_build_object('status', 'balance', 'orderId', new_order_id, 'total', balance);
end;
$$;

create function public.save_gift_checkout_preference(
  p_order_id bigint, p_user_id uuid, p_preference_id text, p_checkout_url text
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  gift_purchase public.gift_purchases%rowtype;
  checkout public.orders%rowtype;
  balance_payment public.payments%rowtype;
begin
  select purchase.* into gift_purchase
  from public.gift_purchases purchase
  join public.gift_purchase_coupons link on link.purchase_id = purchase.id
  join public.coupon_redemptions redemption on redemption.coupon_id = link.coupon_id
  where redemption.order_id = p_order_id for update of purchase;
  if not found or gift_purchase.status <> 'approved' then return null; end if;
  select * into checkout from public.orders where id = p_order_id and user_id = p_user_id for update;
  if not found or checkout.status not in ('draft', 'submitted') or checkout.total_clp <= 0 then return null; end if;
  select * into balance_payment from public.payments where order_id = p_order_id and provider = 'mercado_pago' for update;
  if not found or balance_payment.status not in ('pending', 'rejected', 'cancelled') then return null; end if;
  if balance_payment.provider_preference_id is not null then
    return jsonb_build_object('preferenceId', balance_payment.provider_preference_id, 'initPoint', checkout.price_snapshot ->> 'mp_checkout_url');
  end if;

  update public.payments set provider_preference_id = p_preference_id where id = balance_payment.id;
  update public.orders set status = 'submitted', submitted_at = now(), updated_at = now(),
    price_snapshot = price_snapshot || jsonb_build_object('mp_preference_id', p_preference_id, 'mp_checkout_url', p_checkout_url)
  where id = p_order_id;
  insert into public.order_status_history (order_id, status, note)
  values (p_order_id, 'submitted', 'Gift card aplicada. Esperando el pago de la diferencia en Mercado Pago.');
  return jsonb_build_object('preferenceId', p_preference_id, 'initPoint', p_checkout_url);
end;
$$;

revoke execute on function public.prepare_gift_checkout(text, uuid, jsonb, jsonb, integer, integer, jsonb, text, jsonb, text) from public, anon, authenticated;
grant execute on function public.prepare_gift_checkout(text, uuid, jsonb, jsonb, integer, integer, jsonb, text, jsonb, text) to service_role;
revoke execute on function public.save_gift_checkout_preference(bigint, uuid, text, text) from public, anon, authenticated;
grant execute on function public.save_gift_checkout_preference(bigint, uuid, text, text) to service_role;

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
  if current_order.price_snapshot ->> 'gift_card_redemption' = 'true' and current_order.total_clp > 0 and not exists (
    select 1 from public.payments where order_id = p_order_id and provider = 'mercado_pago'
      and status = 'approved' and amount_clp = current_order.total_clp
  ) then
    raise exception 'Mercado Pago todavía no aprobó el pago de la diferencia.';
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

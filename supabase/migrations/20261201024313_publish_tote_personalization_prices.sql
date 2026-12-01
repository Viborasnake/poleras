-- Conserva la vinculación por talla y color al publicar ambos precios de Tote Bag.
create or replace function public.publish_supplier_product_price(
  p_supplier_product_id bigint,
  p_price_clp integer,
  p_personalization_base_price_clp integer
)
returns table (supplier_product_id bigint, published_variant_count bigint)
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  published_count bigint;
  published_product_id bigint;
begin
  if not (select public.is_admin()) then
    raise exception 'Solo una cuenta administradora puede publicar precios';
  end if;
  if p_price_clp is null or p_price_clp <= 0 then
    raise exception 'El precio de catálogo debe ser mayor que cero';
  end if;
  if p_personalization_base_price_clp is not null and p_personalization_base_price_clp <= 0 then
    raise exception 'La base de personalización debe ser mayor que cero';
  end if;

  if exists (
    select 1
    from public.supplier_products as item
    join public.supplier_categories as category on category.id = item.category_id
    where item.id = p_supplier_product_id
      and item.kind = 'garment'
      and category.slug = 'tote-bag'
  ) then
    -- La RPC original ya vincula las variantes de la talla comercial
    -- en los colores habilitados. Ambas escrituras son parte de esta transacción.
    perform public.publish_supplier_product_price(p_supplier_product_id, p_price_clp);
  end if;

  update public.supplier_products
  set confirmed_price_clp = p_price_clp,
      price_confirmed_at = now(),
      price_confirmed_by = auth.uid(),
      personalization_base_price_clp = p_personalization_base_price_clp,
      personalization_price_set_at = case when p_personalization_base_price_clp is null then null else now() end,
      personalization_price_set_by = case when p_personalization_base_price_clp is null then null else auth.uid() end,
      updated_at = now()
  where id = p_supplier_product_id
  returning id into published_product_id;
  if published_product_id is null then
    raise exception 'No encontramos el producto de proveedor %', p_supplier_product_id;
  end if;

  update public.product_variants as variant
  set price_clp = p_price_clp,
      personalization_base_price_clp = p_personalization_base_price_clp,
      updated_at = now()
  where exists (
    select 1 from public.supplier_product_variants as link
    where link.supplier_product_id = p_supplier_product_id
      and link.product_variant_id = variant.id
  );
  get diagnostics published_count = row_count;
  if published_count = 0 then
    raise exception 'Este producto no tiene variantes vinculadas para publicar';
  end if;
  return query select published_product_id, published_count;
end;
$$;

revoke all on function public.publish_supplier_product_price(bigint, integer, integer) from public, anon;
grant execute on function public.publish_supplier_product_price(bigint, integer, integer) to authenticated;

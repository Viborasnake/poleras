-- Retirar una talla de Tote Bag también retira sus variantes de la venta.
-- Se conservan las filas que referencian los pedidos y sus precios históricos.
create function private.retire_variants_for_removed_catalog_size()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  update public.product_variants as variant
  set active = false, updated_at = now()
  from public.product_models as model
  where variant.product_model_id = model.id
    and model.code = old.model_code
    and variant.size = old.size_code
    and variant.active
    and not exists (
      select 1
      from public.catalog_product_sizes as size
      where size.model_code = model.code and size.size_code = variant.size
    );
  return null;
end;
$$;

create trigger retire_variants_after_catalog_size_change
after delete or update of model_code, size_code on public.catalog_product_sizes
for each row when (old.model_code = 'tote')
execute function private.retire_variants_for_removed_catalog_size();

-- Retira las variantes heredadas de las tallas S y L ya eliminadas.
update public.product_variants as variant
set active = false, updated_at = now()
from public.product_models as model
where variant.product_model_id = model.id
  and model.code = 'tote'
  and variant.size in ('S', 'L')
  and variant.active
  and not exists (
    select 1
    from public.catalog_product_sizes as size
    where size.model_code = model.code and size.size_code = variant.size
  );

create or replace function direct_quote_private.commercial_document(p_document jsonb, p_number bigint)
returns jsonb language plpgsql immutable set search_path = '' as $$
declare
  rows jsonb;
  images jsonb;
  subtotal bigint;
  discount bigint := (p_document ->> 'discount')::bigint;
  tax bigint := (p_document ->> 'tax')::bigint;
  taxed boolean := (p_document ->> 'taxApplied')::boolean;
begin
  if p_document is null or octet_length(p_document::text) > 1800000
     or jsonb_array_length(p_document -> 'lines') not between 1 and 500
     or jsonb_array_length(p_document -> 'images') > 4
     or btrim(coalesce(p_document #>> '{client,name}', '')) = ''
     or (nullif(btrim(p_document #>> '{client,email}'), '') is not null
         and btrim(p_document #>> '{client,email}') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
     or coalesce(p_document ->> 'description', '') = '' then
    raise exception 'Completa el documento comercial.';
  end if;
  select jsonb_agg(jsonb_build_object(
      'name', x.item ->> 'name', 'detail', x.item ->> 'detail',
      'quantity', (x.item ->> 'quantity')::bigint, 'unitPrice', (x.item ->> 'unitPrice')::bigint,
      'total', (x.item ->> 'quantity')::bigint * (x.item ->> 'unitPrice')::bigint
    ) order by x.ord),
    sum((x.item ->> 'quantity')::bigint * (x.item ->> 'unitPrice')::bigint)
    into rows, subtotal
    from jsonb_array_elements(p_document -> 'lines') with ordinality as x(item, ord)
    where btrim(coalesce(x.item ->> 'name', '')) <> ''
      and (x.item ->> 'quantity')::bigint > 0 and (x.item ->> 'unitPrice')::bigint >= 0;
  if rows is null or jsonb_array_length(rows) <> jsonb_array_length(p_document -> 'lines')
     or discount is null or discount < 0 or discount > subtotal or taxed is null
     or tax is distinct from (case when taxed then round((subtotal - discount) * 0.19)::bigint else 0 end) then
    raise exception 'Revisa las líneas y los totales comerciales.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('src', x.item ->> 'src', 'caption', x.item ->> 'caption') order by x.ord), '[]'::jsonb)
    into images from jsonb_array_elements(p_document -> 'images') with ordinality as x(item, ord)
    where char_length(x.item ->> 'src') <= 360000 and x.item ->> 'src' ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$';
  return jsonb_build_object(
    'code', 'COT-' || lpad(p_number::text, greatest(5, length(p_number::text)), '0'),
    'issueDate', (p_document ->> 'issueDate')::date, 'dueDate', (p_document ->> 'dueDate')::date,
    'description', p_document ->> 'description',
    'client', (select jsonb_object_agg(k, coalesce(p_document -> 'client' ->> k, '')) from unnest(array['name','rut','email','phone']) k),
    'seller', (select jsonb_object_agg(k, coalesce(p_document -> 'seller' ->> k, '')) from unnest(array['name','rut','address','email','phone']) k),
    'terms', (select jsonb_object_agg(k, coalesce(p_document -> 'terms' ->> k, '')) from unnest(array['payment','delivery','notes']) k),
    'lines', rows, 'images', images, 'subtotal', subtotal, 'discount', discount, 'tax', tax,
    'taxApplied', taxed, 'total', subtotal - discount + tax
  );
end;
$$;

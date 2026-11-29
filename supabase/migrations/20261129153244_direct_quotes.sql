create schema if not exists direct_quote_private;
revoke all on schema direct_quote_private from public;
grant usage on schema direct_quote_private to anon, authenticated;

create table public.direct_quotes (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity unique,
  working jsonb not null check (jsonb_typeof(working) = 'object' and octet_length(working::text) <= 1800000),
  client_name text generated always as (working #>> '{client,name}') stored,
  description text generated always as (working ->> 'description') stored,
  status text not null default 'draft' check (status in ('draft','sent','viewed','accepted','rejected','expired','production','delivered','paid')),
  published_due date,
  version bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index direct_quotes_active_number on public.direct_quotes (number desc) where deleted_at is null;

create table public.direct_quote_revisions (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.direct_quotes(id) on delete cascade,
  token text not null unique default (replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')),
  document jsonb not null,
  due_date date not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  viewed_at timestamptz
);
create index direct_quote_revision_history on public.direct_quote_revisions (quote_id, created_at desc);
create unique index direct_quote_one_active on public.direct_quote_revisions (quote_id) where revoked_at is null;

create table public.direct_quote_events (
  id bigint generated always as identity primary key,
  quote_id uuid not null references public.direct_quotes(id) on delete cascade,
  revision_id uuid references public.direct_quote_revisions(id) on delete cascade,
  event text not null,
  note text,
  actor uuid,
  request_id uuid,
  created_at timestamptz not null default now(),
  unique (revision_id, request_id)
);
create index direct_quote_event_history on public.direct_quote_events (quote_id, id desc);

create table public.direct_quote_dtf_presets (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 100),
  width numeric not null check (width > 0 and width < 'Infinity'::numeric),
  height numeric not null check (height > 0 and height < 'Infinity'::numeric),
  price bigint not null check (price >= 0),
  gap numeric not null check (gap >= 0 and gap < 'Infinity'::numeric),
  margin numeric not null check (margin >= 0 and 2 * margin < least(width, height))
);

alter table public.direct_quotes enable row level security;
alter table public.direct_quote_revisions enable row level security;
alter table public.direct_quote_events enable row level security;
alter table public.direct_quote_dtf_presets enable row level security;

revoke all on public.direct_quotes, public.direct_quote_revisions, public.direct_quote_events, public.direct_quote_dtf_presets from public, anon, authenticated;
grant select on public.direct_quotes, public.direct_quote_revisions, public.direct_quote_events to authenticated;
grant select, insert, update, delete on public.direct_quote_dtf_presets to authenticated;
create policy direct_quotes_read on public.direct_quotes for select to authenticated using ((select public.is_admin()) and deleted_at is null);
create policy direct_quote_revisions_read on public.direct_quote_revisions for select to authenticated using ((select public.is_admin()));
create policy direct_quote_events_read on public.direct_quote_events for select to authenticated using ((select public.is_admin()));
create policy direct_quote_dtf_presets_admin on public.direct_quote_dtf_presets for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Rebuild the commercial document from a fixed set of fields. The working
-- record is never part of an anonymous request or response.
create function direct_quote_private.commercial_document(p_document jsonb, p_number bigint)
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
     or coalesce(p_document #>> '{client,email}', '') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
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

create function direct_quote_private.manage(
  p_action text, p_id uuid, p_version bigint, p_working jsonb, p_document jsonb, p_value text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  quote public.direct_quotes%rowtype;
  revision public.direct_quote_revisions%rowtype;
  commercial jsonb;
  event_name text;
  event_note text;
  event_request uuid;
  actor_id uuid := auth.uid();
  today date := (now() at time zone 'America/Santiago')::date;
begin
  if actor_id is null or public.is_admin() is not true then
    raise exception 'Se requieren permisos de administración.' using errcode = '42501';
  end if;
  select * into quote from public.direct_quotes where id = p_id and deleted_at is null for update;
  if p_action in ('create','duplicate') then
    if found then
      if quote.working is distinct from p_working then
        raise exception 'La cotización ya existe. Vuelve al listado y ábrela para editar.';
      end if;
      return jsonb_build_object('id', quote.id, 'number', quote.number, 'version', quote.version, 'status', quote.status);
    end if;
    insert into public.direct_quotes (id, working) values (p_id, p_working) returning * into quote;
    event_name := case when p_action = 'duplicate' then 'duplicated' else 'created' end;
    event_note := case when p_action = 'duplicate' then left(p_value, 100) end;
  elsif not found then
    raise exception 'La cotización ya no está disponible.';
  elsif p_action in ('save','publish') then
    if quote.version is distinct from p_version and quote.working is distinct from p_working then
      raise exception 'Hay una edición más reciente. Vuelve a abrir la cotización antes de guardar.';
    end if;
    if quote.working is distinct from p_working then
      update public.direct_quotes set working = p_working, version = version + 1, updated_at = now()
        where id = quote.id returning * into quote;
      event_name := 'edited';
    end if;
    if p_action = 'publish' then
      commercial := direct_quote_private.commercial_document(p_document, quote.number);
      if (commercial ->> 'dueDate')::date is null or (commercial ->> 'issueDate')::date is null
         or (commercial ->> 'dueDate')::date < today
         or (commercial ->> 'dueDate')::date - (commercial ->> 'issueDate')::date not in (3, 5, 10, 15, 30, 60) then
        raise exception 'Revisa las fechas de emisión y vigencia.';
      end if;
      select * into revision from public.direct_quote_revisions where quote_id = quote.id and revoked_at is null;
      if revision.document is distinct from commercial then
        if quote.status in ('accepted','production','delivered','paid') then
          raise exception 'Duplica la cotización para enviar una nueva propuesta después de la aceptación.';
        end if;
        update public.direct_quote_revisions set revoked_at = now() where id = revision.id;
        insert into public.direct_quote_revisions (quote_id, document, due_date)
          values (quote.id, commercial, (commercial ->> 'dueDate')::date) returning * into revision;
        update public.direct_quotes set status = 'sent', published_due = revision.due_date, updated_at = now()
          where id = quote.id returning * into quote;
        event_name := 'published';
      end if;
    end if;
  elsif p_action = 'revoke' then
    update public.direct_quote_revisions set revoked_at = now()
      where quote_id = quote.id and revoked_at is null returning * into revision;
    if found then event_name := 'revoked'; end if;
  elsif p_action = 'delete' then
    update public.direct_quote_revisions set revoked_at = now() where quote_id = quote.id and revoked_at is null;
    update public.direct_quotes set deleted_at = now() where id = quote.id;
  elsif p_action = 'status' then
    if p_value is null or not (
      (p_value in ('accepted','rejected') and quote.status in ('sent','viewed')) or
      (p_value = 'production' and quote.status = 'accepted') or
      (p_value = 'delivered' and quote.status = 'production') or
      (p_value = 'paid' and quote.status in ('accepted','production','delivered'))
    ) then raise exception 'Este cambio de estado no está disponible.'; end if;
    update public.direct_quotes set status = p_value, updated_at = now() where id = quote.id returning * into quote;
    event_name := 'status';
    event_note := p_value;
  elsif p_action = 'email' then
    select * into revision from public.direct_quote_revisions where quote_id = quote.id and id = p_value::uuid;
    if not found then raise exception 'La versión no está disponible.'; end if;
    event_name := 'email';
    event_request := (p_document ->> 'requestId')::uuid;
    if event_request is null then raise exception 'Falta identificar el correo.'; end if;
    event_note := revision.document #>> '{client,email}';
  else
    raise exception 'Acción no disponible.';
  end if;
  if event_name is not null then
    insert into public.direct_quote_events (quote_id, revision_id, event, note, actor, request_id)
      values (quote.id, revision.id, event_name, event_note, actor_id, event_request)
      on conflict (revision_id, request_id) do nothing;
  end if;
  return jsonb_build_object('id', quote.id, 'number', quote.number, 'version', quote.version, 'status', quote.status,
    'token', case when p_action = 'publish' then revision.token end);
end;
$$;

create function direct_quote_private.view_document(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  active public.direct_quote_revisions%rowtype;
  quote public.direct_quotes%rowtype;
  current_quote uuid;
begin
  if p_token is null or p_token !~ '^[a-f0-9]{64}$' then return null; end if;
  select quote_id into current_quote from public.direct_quote_revisions where token = p_token and revoked_at is null;
  if not found then return null; end if;
  select * into quote from public.direct_quotes where id = current_quote and deleted_at is null for update;
  if not found then return null; end if;
  select * into active from public.direct_quote_revisions where token = p_token and revoked_at is null;
  if not found then return null; end if;
  if active.due_date < (now() at time zone 'America/Santiago')::date then
    if quote.status in ('sent','viewed') then
      update public.direct_quotes set status = 'expired', updated_at = now() where id = quote.id;
    end if;
    return jsonb_build_object('expired', true);
  end if;
  if active.viewed_at is null then
    update public.direct_quote_revisions set viewed_at = now() where id = active.id;
    insert into public.direct_quote_events (quote_id, revision_id, event) values (quote.id, active.id, 'viewed');
    if quote.status = 'sent' then
      update public.direct_quotes set status = 'viewed', updated_at = now() where id = quote.id;
    end if;
  end if;
  return jsonb_build_object('document', active.document);
end;
$$;

create function public.manage_direct_quote(
  p_action text, p_id uuid, p_version bigint default null, p_working jsonb default null,
  p_document jsonb default null, p_value text default null
) returns jsonb language sql security invoker set search_path = '' as $$
  select direct_quote_private.manage(p_action, p_id, p_version, p_working, p_document, p_value);
$$;

create function public.view_direct_quote(p_token text)
returns jsonb language sql security invoker set search_path = '' as $$
  select direct_quote_private.view_document(p_token);
$$;

revoke execute on all functions in schema direct_quote_private from public, anon, authenticated;
revoke execute on function public.manage_direct_quote(text,uuid,bigint,jsonb,jsonb,text) from public, anon, authenticated;
revoke execute on function public.view_direct_quote(text) from public, anon, authenticated;
grant execute on function direct_quote_private.manage(text,uuid,bigint,jsonb,jsonb,text),
  public.manage_direct_quote(text,uuid,bigint,jsonb,jsonb,text) to authenticated;
grant execute on function direct_quote_private.view_document(text),
  public.view_direct_quote(text) to anon, authenticated;

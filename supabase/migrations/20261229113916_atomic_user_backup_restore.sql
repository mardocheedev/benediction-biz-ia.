create or replace function public.restore_user_backup(
  p_clients jsonb,
  p_sales jsonb,
  p_expenses jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_clients integer := 0;
  v_sales integer := 0;
  v_expenses integer := 0;
begin
  if v_user_id is null then
    raise exception 'Authentification requise' using errcode = '42501';
  end if;

  if pg_catalog.jsonb_typeof(p_clients) <> 'array'
     or pg_catalog.jsonb_typeof(p_sales) <> 'array'
     or pg_catalog.jsonb_typeof(p_expenses) <> 'array' then
    raise exception 'Format de sauvegarde invalide' using errcode = '22023';
  end if;

  if pg_catalog.jsonb_array_length(p_clients)
     + pg_catalog.jsonb_array_length(p_sales)
     + pg_catalog.jsonb_array_length(p_expenses) > 50000 then
    raise exception 'Limite de 50 000 enregistrements dépassée' using errcode = '22023';
  end if;

  if exists (
    select 1 from pg_catalog.jsonb_array_elements(p_clients) e
    where pg_catalog.jsonb_typeof(e) <> 'object'
       or e->>'user_id' is distinct from v_user_id::text
  ) or exists (
    select 1 from pg_catalog.jsonb_array_elements(p_sales) e
    where pg_catalog.jsonb_typeof(e) <> 'object'
       or e->>'user_id' is distinct from v_user_id::text
  ) or exists (
    select 1 from pg_catalog.jsonb_array_elements(p_expenses) e
    where pg_catalog.jsonb_typeof(e) <> 'object'
       or e->>'user_id' is distinct from v_user_id::text
  ) then
    raise exception 'La sauvegarde contient des données appartenant à un autre compte' using errcode = '42501';
  end if;

  insert into public.clients (id, user_id, name, phone, email, notes, created_at)
  select x.id, v_user_id, x.name, x.phone, x.email, x.notes, coalesce(x.created_at, pg_catalog.now())
  from pg_catalog.jsonb_to_recordset(p_clients) as x(
    id uuid, user_id uuid, name text, phone text, email text, notes text, created_at timestamptz
  )
  on conflict (id) do nothing;
  get diagnostics v_clients = row_count;

  insert into public.expenses (id, user_id, description, amount, currency, expense_date, created_at)
  select x.id, v_user_id, x.description, x.amount, x.currency,
         coalesce(x.expense_date, current_date), coalesce(x.created_at, pg_catalog.now())
  from pg_catalog.jsonb_to_recordset(p_expenses) as x(
    id uuid, user_id uuid, description text, amount numeric, currency text,
    expense_date date, created_at timestamptz
  )
  on conflict (id) do nothing;
  get diagnostics v_expenses = row_count;

  insert into public.sales (id, user_id, client_id, description, amount, currency, sale_date, created_at)
  select x.id, v_user_id, x.client_id, x.description, x.amount, x.currency,
         coalesce(x.sale_date, current_date), coalesce(x.created_at, pg_catalog.now())
  from pg_catalog.jsonb_to_recordset(p_sales) as x(
    id uuid, user_id uuid, client_id uuid, description text, amount numeric,
    currency text, sale_date date, created_at timestamptz
  )
  on conflict (id) do nothing;
  get diagnostics v_sales = row_count;

  return pg_catalog.jsonb_build_object(
    'success', true,
    'clients_inserted', v_clients,
    'expenses_inserted', v_expenses,
    'sales_inserted', v_sales,
    'duplicates_ignored', (
      pg_catalog.jsonb_array_length(p_clients) - v_clients
      + pg_catalog.jsonb_array_length(p_expenses) - v_expenses
      + pg_catalog.jsonb_array_length(p_sales) - v_sales
    )
  );
end;
$function$;

revoke all on function public.restore_user_backup(jsonb, jsonb, jsonb) from public;
revoke all on function public.restore_user_backup(jsonb, jsonb, jsonb) from anon;
grant execute on function public.restore_user_backup(jsonb, jsonb, jsonb) to authenticated;

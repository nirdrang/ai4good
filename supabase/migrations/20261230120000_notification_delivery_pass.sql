alter table public.notification_deliveries
  add column tries integer not null default 0,
  add column available_at timestamptz not null default clock_timestamp();

drop index public.notification_deliveries_unsent_idx;
create index notification_deliveries_unsent_idx on public.notification_deliveries (available_at) where state <> 'sent';

create function public.claim_notification_deliveries()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_claimed jsonb;
begin
  loop
    select d.event_id into v_event_id
      from public.notification_deliveries d
      join public.notification_events e on e.id = d.event_id
     where d.state <> 'sent' and d.available_at <= clock_timestamp()
     order by d.available_at
     limit 1
       for update of e skip locked;
    if v_event_id is null then return '[]'::jsonb; end if;

    with claimed as (
      update public.notification_deliveries d
         set available_at = clock_timestamp() + least(interval '2 minutes' * power(2, least(d.tries, 5)), interval '1 hour'),
             tries = d.tries + 1
       where d.event_id = v_event_id and d.state <> 'sent' and d.available_at <= clock_timestamp()
      returning d.*
    )
    select jsonb_agg(jsonb_build_object(
             'id', c.id,
             'eventId', c.event_id,
             'recipientId', c.recipient_id,
             'address', c.recipient_address,
             'channel', c.channel,
             'subject', c.subject,
             'body', c.body,
             'idempotencyKey', c.idempotency_key
           ) order by c.created_at, c.id)
      into v_claimed
      from claimed c;
    if v_claimed is not null then return v_claimed; end if;
  end loop;
end;
$$;
revoke execute on function public.claim_notification_deliveries() from public, anon, authenticated;
grant execute on function public.claim_notification_deliveries() to service_role;

create or replace function public.apply_delivery_results(p_results jsonb, p_epoch text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_result jsonb;
  v_event_id uuid;
  v_touched uuid[] := '{}'::uuid[];
begin
  perform 1 from public.notification_events e
   where e.id in (
     select d.event_id from public.notification_deliveries d
      where d.id in (select (r->>'id')::uuid from jsonb_array_elements(coalesce(p_results, '[]'::jsonb)) r)
   )
   order by e.id
     for update;

  for v_result in select value from jsonb_array_elements(coalesce(p_results, '[]'::jsonb)) loop
    v_event_id := null;
    if v_result->>'outcome' = 'accepted' then
      update public.notification_deliveries
         set state = 'sent',
             delivered_by_process = coalesce(delivered_by_process, p_epoch),
             accepted_at = coalesce(accepted_at, now()),
             provider_receipt = coalesce(nullif(v_result->'receipt', 'null'::jsonb), provider_receipt)
       where id = (v_result->>'id')::uuid
       returning event_id into v_event_id;
    else
      update public.notification_deliveries
         set state = 'retrying'
       where id = (v_result->>'id')::uuid and state <> 'sent'
       returning event_id into v_event_id;
    end if;
    if v_event_id is not null and not (v_event_id = any(v_touched)) then
      v_touched := v_touched || v_event_id;
    end if;
  end loop;

  update public.notification_events e
     set attempts = e.attempts + 1,
         state = case
           when exists (select 1 from public.notification_deliveries d where d.event_id = e.id and d.state <> 'sent')
             then 'retrying'::public.notification_state
           else 'sent'::public.notification_state
         end
   where e.id = any(v_touched);
end;
$$;
revoke execute on function public.apply_delivery_results(jsonb, text) from public, anon, authenticated;
grant execute on function public.apply_delivery_results(jsonb, text) to service_role;

create function public.notification_sweep()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_key text;
begin
  if not exists (
    select 1 from public.notification_deliveries where state <> 'sent' and available_at <= clock_timestamp()
  ) then return; end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'notification_pass_url';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'coordinator_service_key';
  if v_url is null or v_key is null then return; end if;
  perform net.http_post(
    url := v_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || v_key, 'apikey', v_key)
  );
end;
$$;
revoke execute on function public.notification_sweep() from public, anon, authenticated;

select cron.schedule('notification-sweep', '* * * * *', 'select public.notification_sweep()');

notify pgrst, 'reload schema';

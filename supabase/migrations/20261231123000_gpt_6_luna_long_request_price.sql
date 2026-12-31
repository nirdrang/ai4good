alter table public.prd_rate_versions
  drop constraint prd_rate_versions_rate_card_check,
  add constraint prd_rate_versions_rate_card_check check (rate_card in ('up-to-100k', 'over-100k', 'up-to-272k', 'over-272k'));

alter table public.prd_ledger_entries
  drop constraint prd_ledger_entries_rate_card_check,
  add constraint prd_ledger_entries_rate_card_check
    check (rate_card is null or rate_card in ('up-to-100k', 'over-100k', 'up-to-272k', 'over-272k'));

insert into public.prd_rate_versions (model, version, effective_from, rate_card, category, usd) values
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'up-to-272k', 'input', 0.100000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'up-to-272k', 'output', 0.500000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'up-to-272k', 'cache-read', 0.010000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'up-to-272k', 'cache-write', 0.125000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'over-272k', 'input', 0.200000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'over-272k', 'output', 0.750000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'over-272k', 'cache-read', 0.020000),
  ('gpt-6-luna', 2, timestamptz '2026-12-31 00:00:00+00', 'over-272k', 'cache-write', 0.250000);

create function public.prd_rate_card(p_model text, p_version integer, p_prompt_tokens bigint)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct rate_card
    from public.prd_rate_versions
   where model = p_model
     and version = p_version
     and case rate_card
       when 'up-to-100k' then p_prompt_tokens <= 100000
       when 'over-100k' then p_prompt_tokens > 100000
       when 'up-to-272k' then p_prompt_tokens <= 272000
       when 'over-272k' then p_prompt_tokens > 272000
     end;
$$;

revoke execute on function public.prd_rate_card(text, integer, bigint) from public, anon, authenticated, service_role;

create or replace function public.prd_settle_event(
  p_event uuid,
  p_input bigint,
  p_output bigint,
  p_read bigint,
  p_write bigint
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_event public.prd_provider_events%rowtype;
  v_res public.prd_reservations%rowtype;
  v_card text;
  v_cost numeric;
  v_fee numeric;
  v_key text;
  v_before numeric;
begin
  select * into v_event from public.prd_provider_events where id = p_event for update;
  select * into v_res from public.prd_reservations where turn_id = v_event.turn_id;
  v_card := public.prd_rate_card(v_res.model, v_res.rate_version, p_input + p_read + p_write);
  v_cost := round(
    (
      p_input * public.prd_rate(v_res.model, v_res.rate_version, v_card, 'input')
      + p_output * public.prd_rate(v_res.model, v_res.rate_version, v_card, 'output')
      + p_read * public.prd_rate(v_res.model, v_res.rate_version, v_card, 'cache-read')
      + p_write * public.prd_rate(v_res.model, v_res.rate_version, v_card, 'cache-write')
    ) / 1000000,
    6
  );
  v_fee := round(v_cost * v_res.fee_basis_points / 10000, 6);
  v_key := 'event:' || v_event.event_id;
  v_before := public.prd_turn_spend(v_event.turn_id);
  insert into public.prd_ledger_entries (
    project_id, turn_id, component, source_key, amount, rate_card,
    input_tokens, output_tokens, cache_read_tokens, cache_write_tokens
  ) values (
    v_event.project_id, v_event.turn_id, 'provider', v_key, v_cost, v_card,
    p_input, p_output, p_read, p_write
  );
  insert into public.prd_ledger_entries (project_id, turn_id, component, source_key, amount)
  values (v_event.project_id, v_event.turn_id, 'fee', v_key, v_fee);
  perform public.prd_adjust(v_event.turn_id, v_key, v_before, v_before + v_cost + v_fee);
  update public.prd_provider_events
     set state = 'settled',
         input_tokens = p_input,
         output_tokens = p_output,
         cache_read_tokens = p_read,
         cache_write_tokens = p_write,
         settled_at = clock_timestamp()
   where id = p_event;
end;
$$;

revoke execute on function public.prd_settle_event(uuid, bigint, bigint, bigint, bigint) from public, anon, authenticated, service_role;

create or replace function public.discovery_reply_cost_micros(p_model text, p_at timestamptz, p_requests jsonb)
returns bigint language plpgsql stable security definer set search_path = '' as $$
declare
  v_version integer := public.discovery_rate_version(p_model, p_at);
  v_request jsonb;
  v_input bigint;
  v_cached bigint;
  v_card text;
  v_usd numeric := 0;
begin
  for v_request in select jsonb_array_elements(p_requests)
  loop
    v_input := (v_request->>'input')::bigint;
    v_cached := (v_request->>'cached')::bigint;
    v_card := public.prd_rate_card(p_model, v_version, v_input);
    v_usd := v_usd
      + (v_input - v_cached) * public.prd_rate(p_model, v_version, v_card, 'input')
      + v_cached * public.prd_rate(p_model, v_version, v_card, 'cache-read')
      + (v_request->>'output')::bigint * public.prd_rate(p_model, v_version, v_card, 'output');
  end loop;
  return ceil(v_usd)::bigint;
end;
$$;

revoke execute on function public.discovery_reply_cost_micros(text, timestamptz, jsonb) from public, anon, authenticated, service_role;

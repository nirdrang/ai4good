create function public.coordinator_ask_work_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state public.work_state := case new.status
    when 'open' then 'waiting'
    when 'answered' then 'done'
    when 'withdrawn' then 'cancelled'
  end;
  v_waiting_on public.work_party;
begin
  if v_state = 'waiting' then
    select a.account_type::text::public.work_party into v_waiting_on
      from public.accounts a where a.id = new.waiting_on;
  end if;
  perform public.record_work_state(new.project_id, 'coordinator-ask:' || new.id::text, v_state, v_waiting_on,
    case when v_state = 'waiting' then new.since else clock_timestamp() end);
  return null;
end;
$$;

create trigger open_asks_work_state
  after insert or update of status on public.open_asks
  for each row execute function public.coordinator_ask_work_state();

revoke execute on function public.coordinator_ask_work_state() from public, anon, authenticated, service_role;

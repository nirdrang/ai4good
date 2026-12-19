create or replace function public.log_volunteer_match_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
  values (
    new.id,
    new.state,
    case new.state
      when 'invited' then new.reason
      when 'consented' then 'the volunteer accepted the invitation'
      when 'declined' then new.decline_reason || coalesce(': ' || new.decline_note, '')
      when 'expired' then 'no answer by ' || to_char(new.answer_by at time zone public.volunteer_time_zone(new.volunteer_id), 'YYYY-MM-DD')
    end,
    case new.state when 'invited' then new.matched_by when 'expired' then null else new.volunteer_id end,
    coalesce(new.answered_at, new.created_at)
  )
  on conflict (match_id, kind) do nothing;
  return null;
end;
$$;
revoke execute on function public.log_volunteer_match_event() from public, anon, authenticated, service_role;

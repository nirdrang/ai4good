alter table public.discovery_turns drop constraint discovery_turns_one_credit;
alter table public.discovery_turns add constraint discovery_turns_one_credit check (
  user_message_id is null or (
    (billing = 'opening' and reserved_credits = 0 and coalesce(charged_credits, 0) = 0)
    or (billing = 'kept-open' and reserved_credits = 0 and coalesce(charged_credits, 0) = 0)
    or (billing = 'free' and reserved_credits = 1
      and (charged_credits is null or charged_credits in (0, 1))
      and (status <> 'settled' or charged_credits = 1))
    or (billing = 'fuel' and reserved_credits = 0 and coalesce(charged_credits, 0) = 0)
  )
) not valid;

create or replace function public.discovery_usage(p_account_id uuid, p_organization_id uuid, p_project_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_vetted boolean := false;
  v_utc_day date;
  v_spent integer := 0;
  v_granted integer;
  v_remaining integer;
  v_fuel bigint;
  v_reserved bigint;
  v_available bigint;
  v_spent_today bigint;
  v_next text;
begin
  perform public.assert_account_active(p_account_id);
  v_utc_day := (clock_timestamp() at time zone 'utc')::date;
  select vetted into v_vetted from public.org_vetting where org_id = p_organization_id;
  if not found then
    v_vetted := false;
  end if;
  select spent, granted into v_spent, v_granted
    from public.discovery_spend
   where org_id = p_organization_id and utc_day = v_utc_day;
  if not found then
    v_spent := 0;
    v_granted := public.discovery_daily_grant(v_vetted);
  else
    v_granted := greatest(v_granted, public.discovery_daily_grant(v_vetted));
  end if;
  v_remaining := v_granted - v_spent;
  v_fuel := public.project_fuel_available_micros(p_project_id);
  select coalesce(sum(reserved_micros), 0) into v_reserved
    from public.discovery_turns
   where project_id = p_project_id and billing = 'fuel' and status = 'open';
  v_available := v_fuel - v_reserved;
  select coalesce(sum(actual_micros), 0) into v_spent_today
    from public.discovery_turns
   where project_id = p_project_id and billing = 'fuel' and status = 'settled' and (settled_at at time zone 'utc')::date = v_utc_day;
  if v_remaining >= 1 then
    v_next := 'free';
  elsif v_fuel >= 100000 then
    v_next := 'paid';
  else
    v_next := 'unavailable';
  end if;
  return jsonb_build_object(
    'daily_left', v_remaining,
    'daily_grant', v_granted,
    'available_micros', v_available,
    'reserved_micros', v_reserved,
    'allocation_micros', 0,
    'settled_micros', 0,
    'hold_micros', 100000,
    'spent_today_micros', v_spent_today,
    'next_reply', v_next,
    'next_reset_at', ((v_utc_day + 1)::timestamp at time zone 'utc')
  );
end;
$$;
revoke execute on function public.discovery_usage(uuid, uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.discovery_usage(uuid, uuid, uuid) to service_role;

create or replace function public.discovery_turn_reserve(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid, p_message text,
  p_settings jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role public.org_role;
  v_project public.projects;
  v_need public.need_intakes;
  v_turn public.discovery_turns;
  v_existing public.discovery_turns;
  v_open public.discovery_turns;
  v_key text;
  v_read jsonb;
  v_debit jsonb;
  v_usage jsonb;
  v_max_output integer;
  v_reserved_micros bigint;
  v_reserved_credits integer;
  v_seq integer;
  v_billing public.discovery_billing;
  v_utc_day date;
  v_disabled_at timestamptz;
  v_disabled_reason text;
  v_revision bigint;
  v_document jsonb;
  v_topic_id text;
  v_topic jsonb;
  v_required integer := 0;
  v_ready boolean := true;
  v_next text;
  v_kept_open boolean;
begin
  perform public.assert_account_active(p_account_id);
  select discovery_disabled_at, discovery_disabled_reason into v_disabled_at, v_disabled_reason
    from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
    where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may send a Discovery message' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if v_disabled_at is not null then
    raise exception 'a platform admin switched Discovery off for this organisation — %', v_disabled_reason
      using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'a Discovery message needs a verified email address — this account is email-unverified. Use the verification link sent to the account address, then send the message again'
      using errcode = '42501', detail = 'email-unverified';
  end if;
  if jsonb_typeof(p_settings) is distinct from 'object'
    or p_settings->>'mode' is null or p_settings->>'mode' not in ('answer', 'opening')
    or p_settings->>'user_message_id' is null
    or length(p_settings->>'user_message_id') < 1 or length(p_settings->>'user_message_id') > 200
    or p_settings->>'assistant_message_id' is null
    or p_settings->>'assistant_message_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or jsonb_typeof(p_settings->'answers') is distinct from 'array'
    or jsonb_typeof(p_settings->'model') is distinct from 'string' or btrim(p_settings->>'model') = ''
    or jsonb_typeof(p_settings->'effort') is distinct from 'string' or btrim(p_settings->>'effort') = '' then
    raise exception 'invalid Discovery settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_settings->>'mode' = 'answer' and (p_settings->>'expected_charge' is null or p_settings->>'expected_charge' not in ('free', 'paid')) then
    raise exception 'invalid Discovery settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  foreach v_key in array array['max_output_tokens', 'message_max_chars', 'turn_deadline_seconds'] loop
    if jsonb_typeof(p_settings->v_key) is distinct from 'number'
      or (p_settings->>v_key) !~ '^[0-9]+$' then
      raise exception 'invalid Discovery numeric setting %', v_key using errcode = '22023', detail = 'invalid-request';
    end if;
    if (p_settings->>v_key)::numeric > 2147483583
      or (p_settings->>v_key)::numeric = 0 then
      raise exception 'invalid Discovery numeric setting %', v_key using errcode = '22023', detail = 'invalid-request';
    end if;
  end loop;
  if p_message is not null and length(p_message) > (p_settings->>'message_max_chars')::integer then
    raise exception 'invalid Discovery message or settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_settings->>'mode' = 'answer'
    and coalesce(btrim(p_message), '') = ''
    and jsonb_array_length(p_settings->'answers') = 0 then
    raise exception 'invalid Discovery message or settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  select * into v_project from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  select * into v_need from public.need_intakes where project_id = p_project_id;
  if not found or v_need.stage <> 'discovery_in_progress' then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select * into v_existing from public.discovery_turns
    where project_id = p_project_id and user_message_id = p_settings->>'user_message_id'
      and (p_settings->>'mode' <> 'opening' or status in ('open', 'settled'))
    for update;
  if found then
    v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
    return public.discovery_reply_payload(
      v_existing, v_project, v_need,
      case when v_existing.status = 'open' then 'retry' else 'stored' end,
      v_usage
    );
  end if;
  if p_settings->>'mode' = 'opening' then
    select * into v_existing from public.discovery_turns
      where project_id = p_project_id and billing = 'opening' and status in ('open', 'settled')
      order by seq limit 1 for update;
    if found then
      v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
      return public.discovery_reply_payload(v_existing, v_project, v_need, 'stored', v_usage);
    end if;
  end if;
  select * into v_open from public.discovery_turns where project_id = p_project_id and status = 'open' for update;
  if found then
    if v_open.opened_at > clock_timestamp() - make_interval(secs => (p_settings->>'turn_deadline_seconds')::integer) then
      raise exception 'a Discovery turn is in flight' using errcode = 'P0001', detail = 'turn-in-flight';
    end if;
      update public.discovery_turns set status = 'abandoned', charged_credits = 0, settled_at = clock_timestamp()
        where id = v_open.id;
      if v_open.reserved_credits > 0 then
        perform public.discovery_spend_release(v_open.org_id, v_open.utc_day, v_open.reserved_credits);
      end if;

  end if;
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id
   order by revision desc
   limit 1
   for update;
  if p_settings->>'mode' = 'opening' then
    if v_revision is not null then
      raise exception 'Discovery already has a brief.' using errcode = 'P0001', detail = 'invalid-request';
    end if;
    v_billing := 'opening';
    v_reserved_credits := 0;
    v_read := public.discovery_allowance(p_account_id, p_organization_id, 'read', null);
    v_utc_day := (v_read->>'utc_day')::date;
  else
    if v_revision is not null and exists (
      select 1 from public.discovery_confirmations
       where project_id = p_project_id and revision = v_revision
    ) then
      raise exception 'Discovery is finished. No further reply is charged.'
        using errcode = 'P0001', detail = 'finished';
    end if;
    if v_revision is not null then
      for v_topic_id in select jsonb_array_elements_text(coalesce(v_document->'topicOrder', '[]'::jsonb))
      loop
        v_topic := v_document->'topics'->v_topic_id;
        if coalesce(v_topic->>'required', 'false') = 'true' or v_topic_id in ('priority', 'info', 'owner') then
          v_required := v_required + 1;
          if v_topic->'state'->>'kind' is distinct from 'agreed'
             or coalesce(v_topic->>'needsReview', 'false') = 'true' then
            v_ready := false;
          end if;
        end if;
      end loop;
      if v_required > 0 and v_ready then
        raise exception 'Discovery is ready for review. The AI has stopped asking questions.'
          using errcode = 'P0001', detail = 'discovery-ready';
      end if;
    end if;
    v_kept_open := jsonb_array_length(p_settings->'answers') > 0
      and not exists (
        select 1 from jsonb_array_elements(p_settings->'answers') as a(answer)
         where a.answer->'certain' is distinct from 'false'::jsonb
            or left(btrim(coalesce(a.answer->>'text', '')), 31) is distinct from 'I''m not sure yet. Keep it open.'
      )
      and p_settings ? 'note' and btrim(coalesce(p_settings->>'note', '')) = '';
    v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
    v_next := v_usage->>'next_reply';
    if not v_kept_open and v_next in ('free', 'paid') and v_next is distinct from p_settings->>'expected_charge' then
      raise exception 'The reply cost changed. Review the usage card, then send again.'
        using errcode = 'P0001', detail = 'mode-changed';
    end if;
    if not v_kept_open and v_next is distinct from 'free' and v_next is distinct from 'paid' then
      raise exception 'discovery_allowance refuses: organisation % has no Discovery credits left today — fund project fuel to continue now, or wait for the next UTC day', p_organization_id
        using errcode = 'P0001', detail = 'daily-limit';
    end if;
    if v_kept_open then
      v_billing := 'kept-open';
      v_reserved_credits := 0;
      v_read := public.discovery_allowance(p_account_id, p_organization_id, 'read', null);
      v_utc_day := (v_read->>'utc_day')::date;
    elsif v_next = 'free' then
      v_billing := 'free';
      v_reserved_credits := 1;
      v_debit := public.discovery_allowance(p_account_id, p_organization_id, 'debit', 1);
      v_utc_day := (v_debit->>'utc_day')::date;
    else
      v_billing := 'fuel';
      v_reserved_credits := 0;
      v_read := public.discovery_allowance(p_account_id, p_organization_id, 'read', null);
      v_utc_day := (v_read->>'utc_day')::date;
    end if;
  end if;
  v_max_output := (p_settings->>'max_output_tokens')::integer;
  v_reserved_micros := case when v_billing = 'fuel' then 100000 else 0 end;
  select coalesce(max(seq), 0) + 1 into v_seq from public.discovery_turns where project_id = p_project_id;
  insert into public.discovery_turns (
    project_id, org_id, seq, billing, utc_day, user_message, request_settings,
    max_output_tokens, reserved_micros, reserved_credits, opened_at,
    user_message_id, answers, base_revision
  ) values (
    p_project_id, p_organization_id, v_seq, v_billing, v_utc_day, coalesce(btrim(p_message), ''),
    jsonb_build_object(
      'model', p_settings->>'model', 'max_tokens', v_max_output, 'effort', p_settings->>'effort',
      'assistant_message_id', p_settings->>'assistant_message_id'
    ),
    v_max_output, v_reserved_micros, v_reserved_credits, clock_timestamp(),
    p_settings->>'user_message_id', p_settings->'answers', v_revision::integer
  ) returning * into v_turn;
  v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
  return public.discovery_reply_payload(v_turn, v_project, v_need, null, v_usage);
end;
$$;
revoke execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) to service_role;

create table public.discovery_publications (
  project_id uuid not null references public.projects (id) on delete cascade,
  revision bigint not null,
  published_at timestamptz not null,
  published_by uuid not null references public.accounts (id),
  primary key (project_id, revision)
);
revoke all on table public.discovery_publications from anon, authenticated, service_role;
alter table public.discovery_publications enable row level security;
create trigger discovery_publications_immutable
  before update or delete on public.discovery_publications
  for each row execute function public.discovery_brief_row_immutable();

create or replace function public.discovery_brief_payload(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision bigint;
  v_document jsonb;
  v_confirmation jsonb;
  v_lines jsonb;
  v_published jsonb;
  v_previous jsonb;
begin
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id
   order by revision desc
   limit 1;
  if v_revision is null then
    return jsonb_build_object('revision', null, 'document', null, 'confirmation', null, 'lines', '[]'::jsonb, 'vocabulary', (select coalesce(jsonb_agg(label order by label), '[]'::jsonb) from public.cause_labels),
      'published', null, 'previous', null);
  end if;
  select jsonb_build_object(
    'revision', c.revision,
    'actor_id', c.actor_id,
    'actor_name', c.actor_name,
    'confirmed_at', c.confirmed_at,
    'accepted_gaps', c.accepted_gaps
  ) into v_confirmation
    from public.discovery_confirmations c
   where c.project_id = p_project_id and c.revision = v_revision;
  select jsonb_build_object('revision', r.revision, 'document', r.document, 'published_at', p.published_at) into v_published
    from public.discovery_publications p
    join public.brief_revisions r on r.project_id = p.project_id and r.revision = p.revision
   where p.project_id = p_project_id
   order by p.revision desc
   limit 1;
  select jsonb_build_object('revision', r.revision, 'document', r.document) into v_previous
    from public.brief_revisions r
   where r.project_id = p_project_id and r.revision = v_revision - 1;
  select coalesce(jsonb_agg(m.message order by m.revision), '[]'::jsonb) into v_lines
    from public.discovery_brief_messages m
   where m.project_id = p_project_id;
  return jsonb_build_object(
    'revision', v_revision,
    'document', v_document,
    'confirmation', v_confirmation,
    'lines', coalesce(v_lines, '[]'::jsonb),
    'vocabulary', (select coalesce(jsonb_agg(label order by label), '[]'::jsonb) from public.cause_labels),
    'published', v_published,
    'previous', v_previous
  );
end;
$$;
revoke execute on function public.discovery_brief_payload(uuid) from public, anon, authenticated, service_role;

create or replace function public.discovery_brief_commit(
  p_account_id uuid,
  p_organization_id uuid,
  p_project_id uuid,
  p_base_revision bigint,
  p_action text,
  p_document jsonb,
  p_person_line jsonb,
  p_confirmation jsonb,
  p_turn_deadline_seconds integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.org_role;
  v_need public.need_intakes;
  v_open public.discovery_turns;
  v_revision bigint;
  v_document jsonb;
  v_confirmed boolean;
  v_next bigint;
  v_email text;
  v_gaps jsonb;
  v_at timestamptz;
  v_hint text;
begin
  perform public.assert_account_active(p_account_id);
  if p_action is null or p_action not in ('edit', 'accept', 'ask', 'remove-label', 'finish', 'publish', 'undo')
     or p_turn_deadline_seconds is null or p_turn_deadline_seconds < 1
     or p_base_revision is null or p_base_revision < 1 then
    raise exception 'invalid Discovery brief request' using errcode = '22023', detail = 'invalid-request';
  end if;
  perform 1 from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
    where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may change the Discovery brief' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if exists (
    select 1 from public.organizations
     where id = p_organization_id and discovery_disabled_at is not null
  ) then
    raise exception 'a platform admin switched Discovery off for this organisation'
      using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'a Discovery brief change needs a verified email address — this account is email-unverified. Use the verification link sent to the account address, then try again'
      using errcode = '42501', detail = 'email-unverified';
  end if;
  perform 1 from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  select * into v_need from public.need_intakes where project_id = p_project_id for share;
  if not found or v_need.stage <> 'discovery_in_progress' then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id
   order by revision desc
   limit 1
   for update;
  v_confirmed := v_revision is not null and exists (
    select 1 from public.discovery_confirmations
     where project_id = p_project_id and revision = v_revision
  );
  if v_confirmed and p_action in ('accept', 'ask', 'remove-label', 'undo') then
    raise exception 'Discovery is finished. No further reply is charged.'
      using errcode = 'P0001', detail = 'finished';
  end if;
  if v_revision is null then
    raise exception 'Discovery has no brief yet.' using errcode = 'P0001', detail = 'invalid-request';
  end if;
  if p_base_revision is distinct from v_revision then
    v_hint := jsonb_build_object('revision', v_revision, 'document', v_document)::text;
    raise exception 'The brief changed. Review the latest revision.'
      using errcode = 'P0001', detail = 'stale-revision', hint = v_hint;
  end if;
  select * into v_open from public.discovery_turns
   where project_id = p_project_id and status = 'open' for update;
  if found and v_open.opened_at > clock_timestamp() - make_interval(secs => p_turn_deadline_seconds) then
    raise exception 'a Discovery turn is in flight' using errcode = 'P0001', detail = 'turn-in-flight';
  end if;
  if p_action = 'publish' then
    if not v_confirmed then
      raise exception 'Finish the planning chat before you publish the brief.'
        using errcode = 'P0001', detail = 'not-confirmed';
    end if;
    if not coalesce((select vetted from public.org_vetting where org_id = p_organization_id), false) then
      raise exception 'ai4good vets your organisation before you can publish the brief.'
        using errcode = 'P0001', detail = 'not-vetted';
    end if;
    if p_document is not null or p_person_line is not null or p_confirmation is not null then
      raise exception 'invalid Discovery publish' using errcode = '22023', detail = 'invalid-request';
    end if;
    insert into public.discovery_publications (project_id, revision, published_at, published_by)
    values (p_project_id, v_revision, clock_timestamp(), p_account_id)
    on conflict (project_id, revision) do nothing;
    return public.discovery_brief_payload(p_project_id);
  end if;
  if p_action = 'finish' and v_confirmed then
    return public.discovery_brief_payload(p_project_id);
  end if;
  if p_action = 'finish' then
    if p_document is not null or p_person_line is not null
       or p_confirmation is null or jsonb_typeof(p_confirmation) is distinct from 'object' then
      raise exception 'invalid Discovery finish' using errcode = '22023', detail = 'invalid-request';
    end if;
    if jsonb_typeof(p_confirmation->'acceptedGaps') = 'array' then
      v_gaps := p_confirmation->'acceptedGaps';
    elsif jsonb_typeof(p_confirmation->'accepted_gaps') = 'array' then
      v_gaps := p_confirmation->'accepted_gaps';
    else
      raise exception 'a Discovery finish must name the accepted gaps' using errcode = '22023', detail = 'invalid-request';
    end if;
    if p_confirmation->>'at' is null
       or (p_confirmation->>'revision') !~ '^[0-9]+$'
       or (p_confirmation->>'revision')::bigint is distinct from v_revision then
      raise exception 'a Discovery finish confirms the current revision' using errcode = '22023', detail = 'invalid-request';
    end if;
    begin
      v_at := (p_confirmation->>'at')::timestamptz;
    exception
      when invalid_datetime_format or datetime_field_overflow then
        raise exception 'a Discovery finish must name when it was confirmed'
          using errcode = '22023', detail = 'invalid-request';
    end;
    if v_at is null then
      raise exception 'a Discovery finish must name when it was confirmed'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    select email into v_email from auth.users where id = p_account_id;
    if v_email is null or btrim(v_email) = '' then
      raise exception 'the account has no email address to record as the approver'
        using errcode = 'P0001', detail = 'invalid-request';
    end if;
    insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
    values (p_project_id, v_revision, p_account_id, v_email, v_at, v_gaps);
    if exists (select 1 from public.discovery_publications where project_id = p_project_id)
       and coalesce((select vetted from public.org_vetting where org_id = p_organization_id), false) then
      insert into public.discovery_publications (project_id, revision, published_at, published_by)
      values (p_project_id, v_revision, clock_timestamp(), p_account_id);
    end if;
    return public.discovery_brief_payload(p_project_id);
  end if;
  if p_confirmation is not null then
    raise exception 'only finish records a confirmation' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_document is null then
    if p_person_line is not null then
      raise exception 'a person line belongs to a new revision' using errcode = '22023', detail = 'invalid-request';
    end if;
    return public.discovery_brief_payload(p_project_id);
  end if;
  if jsonb_typeof(p_document) is distinct from 'object' or (p_document->>'schemaVersion') is distinct from '1' then
    raise exception 'invalid Discovery brief document' using errcode = '22023', detail = 'invalid-request';
  end if;
  v_next := v_revision + 1;
  if p_person_line is not null and (
    jsonb_typeof(p_person_line) is distinct from 'object'
    or p_person_line->>'role' is distinct from 'user'
    or p_person_line->>'id' is distinct from 'you-' || v_next::text
  ) then
    raise exception 'invalid Discovery brief person line' using errcode = '22023', detail = 'invalid-request';
  end if;
  insert into public.brief_revisions (project_id, revision, document, created_by)
  values (p_project_id, v_next, p_document, p_account_id);
  if p_person_line is not null then
    insert into public.discovery_brief_messages (project_id, revision, message_id, message)
    values (p_project_id, v_next, p_person_line->>'id', p_person_line);
  end if;
  return public.discovery_brief_payload(p_project_id);
end;
$$;
revoke execute on function public.discovery_brief_commit(uuid, uuid, uuid, bigint, text, jsonb, jsonb, jsonb, integer) from public, anon, authenticated, service_role;
grant execute on function public.discovery_brief_commit(uuid, uuid, uuid, bigint, text, jsonb, jsonb, jsonb, integer) to service_role;

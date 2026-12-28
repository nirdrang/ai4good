create function public.refuse_frozen_discovery(p_project_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.prd_records where project_id = p_project_id) then
    raise exception 'The planning chat is closed. Your volunteer started the detailed plan from your confirmed brief.'
      using errcode = 'P0001', detail = 'discovery-frozen';
  end if;
end;
$$;
revoke execute on function public.refuse_frozen_discovery(uuid) from public, anon, authenticated, service_role;

create or replace function public.prd_refuse_discovery_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.refuse_frozen_discovery(new.project_id);
  return new;
end;
$$;
revoke execute on function public.prd_refuse_discovery_revision() from public, anon, authenticated, service_role;

alter table public.prd_records add column discovery_file_ids uuid[] not null default '{}';

create function public.discovery_confirmed_file_ids(p_project_id uuid, p_revision bigint)
returns uuid[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(f.id order by f.created_at, f.id), '{}')
    from public.discovery_confirmations c
    join public.discovery_files f on f.project_id = c.project_id
     and f.created_at <= c.confirmed_at and (f.removed_at is null or f.removed_at > c.confirmed_at)
   where c.project_id = p_project_id and c.revision = p_revision;
$$;
revoke execute on function public.discovery_confirmed_file_ids(uuid, bigint) from public, anon, authenticated, service_role;

update public.prd_records set discovery_file_ids = public.discovery_confirmed_file_ids(project_id, discovery_revision);

create function public.prd_settle_open_discovery()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_turn public.discovery_turns;
begin
  update public.prd_records set discovery_file_ids = public.discovery_confirmed_file_ids(new.project_id, new.discovery_revision)
   where project_id = new.project_id;
  update public.discovery_turns set status = 'failed', charged_credits = 0, settled_at = clock_timestamp()
   where project_id = new.project_id and status = 'open'
   returning * into v_turn;
  if v_turn.reserved_credits > 0 then
    perform public.discovery_spend_release(v_turn.org_id, v_turn.utc_day, v_turn.reserved_credits);
  end if;
  update public.discovery_files set status = 'failed', heartbeat = clock_timestamp(),
    failure_reason = 'Your volunteer started the detailed plan before this file was read, so it is not in your brief.'
   where project_id = new.project_id and status = 'reading';
  return new;
end;
$$;
revoke execute on function public.prd_settle_open_discovery() from public, anon, authenticated, service_role;

create trigger prd_records_settle_discovery
  after insert on public.prd_records
  for each row execute function public.prd_settle_open_discovery();

create or replace function public.discovery_brief_payload(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_frozen bigint;
  v_plan_state text;
  v_revision bigint;
  v_document jsonb;
  v_confirmation jsonb;
  v_lines jsonb;
  v_published jsonb;
  v_previous jsonb;
begin
  select discovery_revision, state into v_frozen, v_plan_state from public.prd_records where project_id = p_project_id;
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id and (v_frozen is null or revision = v_frozen)
   order by revision desc
   limit 1;
  if v_revision is null then
    return jsonb_build_object('revision', null, 'document', null, 'confirmation', null, 'lines', '[]'::jsonb, 'vocabulary', (select coalesce(jsonb_agg(label order by label), '[]'::jsonb) from public.cause_labels),
      'published', null, 'previous', null, 'frozen', null);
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
    'previous', v_previous,
    'frozen', case when v_frozen is not null then jsonb_build_object('later_changes', exists (
      select 1 from public.brief_revisions where project_id = p_project_id and revision > v_frozen
    ), 'plan_ready', v_plan_state in ('open', 'closed')) end
  );
end;
$$;
revoke execute on function public.discovery_brief_payload(uuid) from public, anon, authenticated, service_role;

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
  perform public.refuse_frozen_discovery(p_project_id);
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
      raise exception 'discovery_allowance refuses: organisation % has no Discovery credits left today — add project credit to continue now, or wait for the next UTC day', p_organization_id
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
      if public.discovery_rate_version(p_settings->>'model', clock_timestamp()) is null then
        raise exception 'no rate is in effect for %, so a paid reply cannot be priced', p_settings->>'model'
          using errcode = '22023', detail = 'invalid-request';
      end if;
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
  perform public.refuse_frozen_discovery(p_project_id);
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

create or replace function public.discovery_file_commit(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid, p_action text, p_file jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_role public.org_role; v_project public.projects; v_revision bigint; v_file public.discovery_files; v_document jsonb;
begin
  perform public.assert_account_active(p_account_id);
  if not exists (select 1 from public.accounts where id = p_account_id and account_type = 'ngo') then
    raise exception 'only NGO accounts may add or remove Discovery files' using errcode = '42501', detail = 'not-an-ngo-account';
  end if;
  perform 1 from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may add or remove files' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if exists (select 1 from public.organizations where id = p_organization_id and discovery_disabled_at is not null) then
    raise exception 'Discovery is switched off for this organisation' using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'verify your email before adding files' using errcode = '42501', detail = 'email-unverified';
  end if;
  select * into v_project from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  perform public.refuse_frozen_discovery(p_project_id);
  if not exists (select 1 from public.need_intakes where project_id = p_project_id and stage = 'discovery_in_progress') then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select max(revision) into v_revision from public.brief_revisions where project_id = p_project_id;
  if exists (select 1 from public.discovery_confirmations where project_id = p_project_id and revision = v_revision) then
    raise exception 'Discovery is finished. No files can be added or removed.' using errcode = 'P0001', detail = 'finished';
  end if;
  if p_action = 'remove' then
    update public.discovery_files set removed_at = clock_timestamp(), removed_by = p_account_id
      where id = (p_file->>'id')::uuid and project_id = p_project_id and removed_at is null returning * into v_file;
    if not found then
      raise exception 'the file is not in this project' using errcode = 'P0001', detail = 'no-such-file';
    end if;
    perform public.append_audit_event('project_file_removed', p_account_id, null, p_organization_id, 'project file removed',
      jsonb_build_object('projectId', p_project_id, 'fileId', v_file.id, 'name', v_file.name), v_file.removed_at);
    select revision, document into v_revision, v_document from public.brief_revisions
      where project_id = p_project_id order by revision desc limit 1 for update;
    if jsonb_typeof(v_document->'fileFacts') = 'array' and exists (
      select 1 from jsonb_array_elements(v_document->'fileFacts') as fact where fact#>>'{source,fileId}' = v_file.id::text
    ) then
      insert into public.brief_revisions(project_id, revision, document, created_by)
        values (p_project_id, v_revision + 1, jsonb_set(v_document, '{fileFacts}', coalesce((
          select jsonb_agg(fact order by position) from jsonb_array_elements(v_document->'fileFacts') with ordinality as kept(fact, position)
            where fact#>>'{source,fileId}' is distinct from v_file.id::text
        ), '[]'::jsonb)), p_account_id);
    end if;
    return to_jsonb(v_file);
  elsif p_action is distinct from 'add' then
    raise exception 'a file action must be add or remove' using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_project.funded_at is null and (select count(*) from public.discovery_files where project_id = p_project_id and removed_at is null) >= 3 then
    raise exception 'You can add up to three files during Discovery while this project is not funded. Remove a Discovery file to add another.'
      using errcode = 'P0001', detail = 'file-limit';
  end if;
  if (select coalesce(sum(size_bytes), 0) from public.discovery_files where project_id = p_project_id and removed_at is null)
      + (p_file->>'sizeBytes')::bigint > 104857600 then
    raise exception 'This project''s files can total 100 MB at most. Remove a file to add this one.'
      using errcode = 'P0001', detail = 'project-files-too-large';
  end if;
  if exists (select 1 from public.discovery_files where project_id = p_project_id and removed_at is null and content_hash = p_file->>'contentHash') then
    raise exception 'This file has already been added.' using errcode = 'P0001', detail = 'duplicate-file';
  end if;
  insert into public.discovery_files(id, project_id, name, media_type, size_bytes, content_hash, created_by)
    values ((p_file->>'id')::uuid, p_project_id, p_file->>'name', p_file->>'mediaType', (p_file->>'sizeBytes')::bigint, p_file->>'contentHash', p_account_id)
    returning * into v_file;
  perform public.append_audit_event('project_file_added', p_account_id, null, p_organization_id, 'project file added',
    jsonb_build_object('projectId', p_project_id, 'fileId', v_file.id, 'name', v_file.name), v_file.created_at);
  return to_jsonb(v_file);
end;
$$;
revoke execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) to service_role;

create or replace function public.viewer_discovery_files(p_project_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_frozen uuid[];
begin
  if not public.viewer_may_read_project_files(p_project_id) then
    return '[]'::jsonb;
  end if;
  select discovery_file_ids into v_frozen from public.prd_records where project_id = p_project_id;
  return (select coalesce(jsonb_agg(to_jsonb(f) order by f.created_at, f.id), '[]'::jsonb)
    from public.discovery_files f
   where f.project_id = p_project_id
     and (v_frozen is null or f.id = any(v_frozen))
     and (f.removed_at is null or (v_frozen is not null and exists (
       select 1 from public.projects p join public.org_memberships m on m.org_id = p.org_id
        where p.id = p_project_id and m.account_id = auth.uid()
     ))));
end;
$$;
revoke execute on function public.viewer_discovery_files(uuid) from public, anon, authenticated, service_role;
grant execute on function public.viewer_discovery_files(uuid) to authenticated;

create or replace function public.my_organizations(p_account_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_email text;
  v_meta jsonb;
  v_name text;
begin
  select email, raw_user_meta_data into v_email, v_meta from auth.users where id = p_account_id;
  if not found then return null; end if;
  select signer_name into v_name from public.acknowledgments
   where account_id = p_account_id order by acknowledged_at desc limit 1;
  v_name := coalesce(
    nullif(btrim(v_name), ''), nullif(btrim(v_meta->>'full_name'), ''), nullif(btrim(v_meta->>'name'), ''),
    split_part(coalesce(v_email, ''), '@', 1)
  );
  return jsonb_build_object(
    'person', jsonb_build_object('name', v_name, 'email', coalesce(v_email, '')),
    'organizations', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', o.id, 'name', o.name, 'role', m.role, 'mission', o.mission, 'country', o.country,
               'website', o.website, 'logo', o.logo, 'vetted', coalesce(v.vetted, false),
               'projects', coalesce((
                 select jsonb_agg(jsonb_build_object(
                          'id', p.id,
                          'title', p.name,
                          'stage', case
                                     when n.stage = 'draft' then 'draft'
                                     when d.project_id is not null then 'declined'
                                     when c.revision is not null and c.revision = b.revision then 'brief-ready'
                                     else 'discovery'
                                   end,
                          'savedAt', n.updated_at,
                          'submittedAt', n.submitted_at,
                          'finishedAt', c.confirmed_at,
                          'declinedAt', d.declined_at,
                          'reason', d.reason,
                          'nextStep', d.reshaping,
                          'waitingQuestions', coalesce((
                            select count(*)
                              from jsonb_array_elements_text(
                                     case when jsonb_typeof(b.document->'questionOrder') = 'array'
                                          then b.document->'questionOrder' else '[]'::jsonb end
                                   ) q(id)
                             where b.document->'questions' ? q.id
                               and (
                                     coalesce(b.document->'topics'->(b.document->'questions'->q.id->>'topicId')->'state'->>'kind', 'open') = 'open'
                                     or coalesce((b.document->'topics'->(b.document->'questions'->q.id->>'topicId')->>'needsReview')::boolean, false)
                                   )
                          ), 0)
                        ) order by p.created_at, p.id)
                   from public.need_intakes n
                   join public.projects p on p.id = n.project_id
                   left join public.discovery_declines d on d.project_id = p.id
                   left join lateral (
                     select x.confirmed_at, x.revision
                       from public.discovery_confirmations x where x.project_id = p.id
                      order by x.revision desc limit 1
                   ) c on true
                   left join lateral (
                     select r.revision, r.document from public.brief_revisions r
                      where r.project_id = p.id
                        and r.revision = coalesce((select g.discovery_revision from public.prd_records g where g.project_id = p.id), r.revision)
                      order by r.revision desc limit 1
                   ) b on true
                  where n.org_id = o.id and p.deleted_at is null
               ), '[]'::jsonb)
             ) order by m.created_at, o.id)
        from public.org_memberships m
        join public.organizations o on o.id = m.org_id
        left join public.org_vetting v on v.org_id = o.id
       where m.account_id = p_account_id
    ), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.my_organizations(uuid) from public, anon, authenticated, service_role;
grant execute on function public.my_organizations(uuid) to service_role;

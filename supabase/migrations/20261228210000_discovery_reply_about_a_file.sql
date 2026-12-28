alter table public.discovery_files add column read_at timestamptz, add column read_facts jsonb;

create or replace function public.discovery_file_read(p_file_id uuid, p_action text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_file public.discovery_files; v_project uuid; v_revision bigint; v_document jsonb; v_total integer;
begin
  select project_id into v_project from public.discovery_files where id = p_file_id;
  perform 1 from public.projects where id = v_project for update;
  select * into v_file from public.discovery_files where id = p_file_id for update;
  if not found or v_file.removed_at is not null or v_file.status <> 'reading' then return null; end if;
  perform public.assert_account_active(v_file.created_by);
  if p_action = 'claim' then
    if v_file.heartbeat is distinct from (p_payload->>'heartbeat')::timestamptz then return null; end if;
    if v_file.read_attempts >= 3 then
      update public.discovery_files set status = 'failed', heartbeat = clock_timestamp(),
        failure_reason = 'This file could not be read. It may be too large or too complex. Remove it and add a smaller file.'
        where id = p_file_id;
      return null;
    end if;
    update public.discovery_files set heartbeat = clock_timestamp(), read_attempts = read_attempts + 1 where id = p_file_id returning * into v_file;
    return jsonb_build_object('file', to_jsonb(v_file), 'brief', public.discovery_brief_payload(v_project),
      'parts', (select coalesce(jsonb_agg(to_jsonb(p) order by part_index), '[]'::jsonb) from public.discovery_file_parts p where file_id = p_file_id));
  elsif p_action = 'heartbeat' then
    update public.discovery_files set heartbeat = clock_timestamp() where id = p_file_id;
  elsif p_action = 'parts' then
    v_total := (p_payload->>'total')::integer;
    if v_total is null or v_total < 1 or (v_file.total_parts > 0 and v_file.total_parts <> v_total) then
      raise exception 'invalid file part count' using errcode = '22023', detail = 'invalid-request';
    end if;
    update public.discovery_files set total_parts = v_total, heartbeat = clock_timestamp() where id = p_file_id;
  elsif p_action = 'part' then
    if (p_payload->>'index')::integer not between 0 and v_file.total_parts - 1 then
      raise exception 'invalid file part index' using errcode = '22023', detail = 'invalid-request';
    end if;
    insert into public.discovery_file_parts(file_id, part_index, digest)
      values (p_file_id, (p_payload->>'index')::integer, p_payload->'digest') on conflict do nothing;
    update public.discovery_files set completed_parts = (select count(*) from public.discovery_file_parts where file_id = p_file_id), heartbeat = clock_timestamp() where id = p_file_id;
  elsif p_action = 'failed' then
    update public.discovery_files set status = 'failed', failure_reason = p_payload->>'reason', heartbeat = clock_timestamp() where id = p_file_id;
  elsif p_action = 'finish' then
    select revision, document into v_revision, v_document from public.brief_revisions where project_id = v_project order by revision desc limit 1;
    if exists (select 1 from public.discovery_confirmations where project_id = v_project and revision = v_revision) then
      raise exception 'Discovery is finished' using errcode = 'P0001', detail = 'finished';
    end if;
    if exists (select 1 from public.discovery_turns where project_id = v_project and status = 'open' and opened_at > clock_timestamp() - interval '150 seconds') then
      return jsonb_build_object('retry', 'turn-in-flight');
    end if;
    if v_revision is null or v_revision is distinct from (p_payload->>'baseRevision')::bigint then
      return jsonb_build_object('retry', 'stale-revision', 'brief', public.discovery_brief_payload(v_project));
    end if;
    if v_file.total_parts = 0 or v_file.completed_parts <> v_file.total_parts then
      raise exception 'the file read is incomplete' using errcode = 'P0001', detail = 'file-reading';
    end if;
    if p_payload->'document' is not null and p_payload->'document' <> 'null'::jsonb and p_payload->'document' is distinct from v_document then
      if p_payload->'document'->>'schemaVersion' is distinct from '1' then
        raise exception 'invalid brief document' using errcode = '22023', detail = 'invalid-request';
      end if;
      insert into public.brief_revisions(project_id, revision, document, created_by) values (v_project, v_revision + 1, p_payload->'document', v_file.created_by);
    end if;
    update public.discovery_files set status = 'read', digest = p_payload->'digest', facts_count = jsonb_array_length(p_payload->'digest'->'facts'), heartbeat = clock_timestamp(),
      read_at = clock_timestamp(), read_facts = p_payload->'digest'->'facts' where id = p_file_id;
  else
    raise exception 'invalid file read action' using errcode = '22023', detail = 'invalid-request';
  end if;
  return to_jsonb((select f from public.discovery_files f where id = p_file_id));
end;
$$;
revoke execute on function public.discovery_file_read(uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_file_read(uuid, text, jsonb) to service_role;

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
  v_file public.discovery_files;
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
  if p_settings->>'about_file_id' is not null
    and (p_settings->>'mode' <> 'answer' or coalesce(btrim(p_message), '') = ''
      or jsonb_array_length(p_settings->'answers') > 0
      or p_settings->>'about_file_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') then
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
    if p_settings->>'about_file_id' is not null then
      select * into v_file from public.discovery_files
        where id = (p_settings->>'about_file_id')::uuid and project_id = p_project_id
          and removed_at is null and status = 'read'
        for update;
      if not found then
        raise exception 'The file is not in this project.' using errcode = 'P0001', detail = 'no-such-file';
      end if;
      if coalesce(p_settings->'about_file_digest', 'null'::jsonb) is distinct from coalesce(v_file.digest, 'null'::jsonb) then
        raise exception 'What the AI took from this file changed. Check it, then send again.' using errcode = 'P0001', detail = 'stale-revision';
      end if;
    end if;
    if v_revision is not null and v_file.id is null then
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
    ) || case when v_file.id is null then '{}'::jsonb
      else jsonb_build_object('about_file', jsonb_build_object('fileId', v_file.id, 'fileName', v_file.name)) end,
    v_max_output, v_reserved_micros, v_reserved_credits, clock_timestamp(),
    p_settings->>'user_message_id', p_settings->'answers', v_revision::integer
  ) returning * into v_turn;
  v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
  return public.discovery_reply_payload(v_turn, v_project, v_need, null, v_usage);
end;
$$;
revoke execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) to service_role;

create or replace function public.discovery_turn_settle(
  p_account_id uuid, p_turn_id uuid, p_outcome text, p_assistant_message text,
  p_input_tokens integer, p_output_tokens integer, p_stop_reason text, p_served_model text, p_elicitation jsonb,
  p_decline jsonb, p_requests jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_turn public.discovery_turns;
  v_role public.org_role;
  v_actual bigint;
  v_charged integer;
  v_document jsonb;
  v_base bigint;
  v_revision bigint;
  v_ui jsonb;
  v_file_id uuid;
begin
  perform public.assert_account_active(p_account_id);
  select * into v_turn from public.discovery_turns where id = p_turn_id;
  if not found then
    raise exception 'no open Discovery turn' using errcode = 'P0001', detail = 'turn-not-open';
  end if;
  perform 1 from public.organizations where id = v_turn.org_id for share;
  perform 1 from public.projects where id = v_turn.project_id for update;
  select * into v_turn from public.discovery_turns where id = p_turn_id for update;
  if v_turn.status <> 'open'  then
    raise exception 'the Discovery turn is not open' using errcode = 'P0001', detail = 'turn-not-open';
  end if;
  select role into v_role from public.org_memberships where org_id = v_turn.org_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may settle a Discovery turn' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if p_outcome = 'failed' then
    update public.discovery_turns set status = 'failed', charged_credits = 0, settled_at = clock_timestamp()
      where id = p_turn_id returning * into v_turn;
    if v_turn.reserved_credits > 0 then
      perform public.discovery_spend_release(v_turn.org_id, v_turn.utc_day, v_turn.reserved_credits);
    end if;
    return jsonb_build_object(
      'turn', to_jsonb(v_turn), 'allowance', public.discovery_allowance(p_account_id, v_turn.org_id, 'read', null),
      'usage', public.discovery_usage(p_account_id, v_turn.org_id, v_turn.project_id)
    );
  end if;
  if p_outcome is distinct from 'completed' then
    raise exception 'invalid Discovery outcome' using errcode = '22023', detail = 'invalid-request';
  end if;
  v_ui := p_elicitation->'ui';
  if p_assistant_message is null
     or p_input_tokens is null or p_input_tokens < 0
     or p_output_tokens is null or p_output_tokens < 0
     or p_output_tokens > v_turn.max_output_tokens
     or p_elicitation is null
     or (p_elicitation->>'replyContract') is distinct from 'true'
     or not public.discovery_reply_requests_valid(p_requests)
     or p_elicitation->'fileDigest'->>'fileId' is distinct from v_turn.request_settings->'about_file'->>'fileId'
     or jsonb_typeof(v_ui) is distinct from 'object' then
    return public.discovery_reply_fail(v_turn, 'invalid-request', 'the reply could not be saved');
  end if;
  v_file_id := (v_turn.request_settings->'about_file'->>'fileId')::uuid;
  if v_file_id is not null then
    perform 1 from public.discovery_files where id = v_file_id and removed_at is null for update;
    if not found then
      return public.discovery_reply_fail(v_turn, 'no-such-file', 'The file is not in this project.');
    end if;
  end if;
  if jsonb_typeof(p_elicitation->'document') = 'object' then
    v_document := p_elicitation->'document';
  end if;
  if coalesce(p_elicitation->>'baseRevision', '') ~ '^[0-9]+$' then
    v_base := (p_elicitation->>'baseRevision')::bigint;
  end if;
  select revision into v_revision from public.brief_revisions
    where project_id = v_turn.project_id
    order by revision desc limit 1 for update;
  if v_document is not null then
    if v_revision is null then
      if v_base is not null then
        return public.discovery_reply_fail(v_turn, 'stale-revision', 'The brief changed. Review the latest revision.');
      end if;
      insert into public.brief_revisions (project_id, revision, document, created_by)
      values (v_turn.project_id, 1, v_document, p_account_id);
    elsif v_base is distinct from v_revision then
      return public.discovery_reply_fail(v_turn, 'stale-revision', 'The brief changed. Review the latest revision.');
    else
      insert into public.brief_revisions (project_id, revision, document, created_by)
      values (v_turn.project_id, v_revision + 1, v_document, p_account_id);
    end if;
  end if;
  if v_file_id is not null then
    update public.discovery_files set digest = p_elicitation->'fileDigest'->'digest',
      facts_count = jsonb_array_length(p_elicitation->'fileDigest'->'digest'->'facts')
      where id = v_file_id;
  end if;
  v_actual := case when v_turn.billing = 'fuel'
    then public.discovery_reply_cost_micros(v_turn.request_settings->>'model', v_turn.opened_at, p_requests)
    else 0 end;
  v_charged := case when v_turn.billing = 'free' then 1 else 0 end;
  update public.discovery_turns set status = 'settled', assistant_message = p_assistant_message, assistant_ui = v_ui, elicitation = p_elicitation->'source',
    input_tokens = p_input_tokens, output_tokens = p_output_tokens, stop_reason = p_stop_reason,
    served_model = p_served_model, actual_micros = v_actual, charged_credits = v_charged,
    overrun_micros = greatest(0, v_actual - reserved_micros), settled_at = clock_timestamp()
    where id = p_turn_id returning * into v_turn;
  if v_turn.reserved_credits > v_charged then
    perform public.discovery_spend_release(v_turn.org_id, v_turn.utc_day, v_turn.reserved_credits - v_charged);
  end if;
  if v_actual > 0 then
    insert into public.fuel_ledger_entries (org_id, project_id, turn_id, kind, amount_micros)
    values (v_turn.org_id, v_turn.project_id, v_turn.id, 'reply_spend', -v_actual);
  end if;
  perform public.discovery_reply_effects(v_turn, p_account_id, v_document, p_decline);
  return jsonb_build_object(
    'turn', to_jsonb(v_turn),
    'allowance', public.discovery_allowance(p_account_id, v_turn.org_id, 'read', null),
    'usage', public.discovery_usage(p_account_id, v_turn.org_id, v_turn.project_id)
  );
end;
$$;

revoke execute on function public.discovery_turn_settle(uuid, uuid, text, text, integer, integer, text, text, jsonb, jsonb, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.discovery_turn_settle(uuid, uuid, text, text, integer, integer, text, text, jsonb, jsonb, jsonb) to service_role;

notify pgrst, 'reload schema';

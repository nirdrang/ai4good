create or replace function public.set_organization_profile(
  p_account_id uuid,
  p_organization_id uuid,
  p_name text,
  p_mission text,
  p_country text,
  p_website text,
  p_logo text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.org_role;
  v_name text;
  v_mission text;
  v_country text;
  v_website text;
  v_logo text;
begin
  perform public.assert_account_active(p_account_id);

  v_name := btrim(p_name, E' \t\r\n\f' || chr(160));
  v_mission := btrim(p_mission, E' \t\r\n\f' || chr(160));
  v_country := btrim(p_country, E' \t\r\n\f' || chr(160));
  v_website := nullif(btrim(p_website, E' \t\r\n\f' || chr(160)), '');
  v_logo := nullif(btrim(p_logo, E' \t\r\n\f' || chr(160)), '');

  if v_name is null or v_name = '' then
    raise exception 'set_organization_profile refuses an empty organisation name'
      using errcode = '22023', detail = 'invalid-name';
  end if;
  if v_mission is null or v_mission = '' then
    raise exception 'set_organization_profile refuses an empty organisation mission'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_country is null or v_country = '' then
    raise exception 'set_organization_profile refuses an empty organisation country'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  perform 1 from public.organizations where id = p_organization_id for update;
  if not found then
    raise exception 'set_organization_profile refuses %: no such organisation', p_organization_id
      using errcode = '23503', detail = 'no-such-organisation';
  end if;

  select role into v_role
    from public.org_memberships
   where org_id = p_organization_id
     and account_id = p_account_id;

  if v_role is null then
    raise exception
      'set_organization_profile refuses %: the caller holds no membership in organisation % — membership is held per organisation',
      p_account_id, p_organization_id
      using errcode = '42501', detail = 'not-a-member';
  end if;

  if v_role <> 'admin' then
    raise exception
      'set_organization_profile refuses %: the caller holds the % role in organisation % — the admin role is held per organisation',
      p_account_id, v_role, p_organization_id
      using errcode = '42501', detail = 'not-an-admin';
  end if;

  update public.organizations
     set name = v_name,
         mission = v_mission,
         country = v_country,
         website = v_website,
         logo = v_logo
   where id = p_organization_id;

  return jsonb_build_object(
    'organization_id', p_organization_id,
    'name', v_name,
    'mission', v_mission,
    'country', v_country,
    'website', v_website,
    'logo', v_logo
  );
end;
$$;

revoke execute on function public.set_organization_profile(uuid, uuid, text, text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.set_organization_profile(uuid, uuid, text, text, text, text, text)
  to service_role;

create function public.my_organizations(p_account_id uuid)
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
                      where r.project_id = p.id order by r.revision desc limit 1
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

notify pgrst, 'reload schema';

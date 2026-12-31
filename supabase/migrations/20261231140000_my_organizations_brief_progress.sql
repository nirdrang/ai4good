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
                          'briefPublished', exists (select 1 from public.discovery_publications x where x.project_id = p.id),
                          'volunteerMatched', p.assigned_volunteer_id is not null
                            or exists (select 1 from public.prd_records g where g.project_id = p.id),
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

notify pgrst, 'reload schema';

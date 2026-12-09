create function public.account_status(p_account_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_email text;
  v_confirmed boolean;
  v_meta jsonb;
  v_type text;
  v_signer text;
  v_org_id uuid;
  v_org_name text;
  v_github jsonb;
  v_profile public.volunteer_profiles;
begin
  select email, email_confirmed_at is not null, coalesce(raw_user_meta_data, '{}'::jsonb)
    into v_email, v_confirmed, v_meta
    from auth.users where id = p_account_id;
  if not found then return null; end if;

  select account_type::text into v_type from public.accounts where id = p_account_id;

  select signer_name into v_signer from public.acknowledgments
   where account_id = p_account_id order by acknowledged_at desc limit 1;

  select o.id, o.name into v_org_id, v_org_name
    from public.org_memberships m join public.organizations o on o.id = m.org_id
   where m.account_id = p_account_id
   order by o.name limit 1;

  select * into v_profile from public.volunteer_profiles where account_id = p_account_id;

  select identity_data into v_github from auth.identities
   where user_id = p_account_id and provider = 'github'
   order by created_at limit 1;

  return jsonb_build_object(
    'email', coalesce(v_email, ''),
    'emailConfirmed', v_confirmed,
    'type', coalesce(v_type, case when v_meta->>'account_type' in ('ngo', 'volunteer') then v_meta->>'account_type' end),
    'finished', v_type is not null,
    'name', coalesce(
      case when v_type is distinct from 'ngo' then
        coalesce(nullif(btrim(v_github->>'full_name'), ''), nullif(btrim(v_github->>'name'), '')) end,
      nullif(btrim(v_signer), ''),
      nullif(btrim(v_meta->>'full_name'), ''), nullif(btrim(v_meta->>'name'), '')
    ),
    'organizationId', v_org_id,
    'organizationName', v_org_name,
    'github', case
      when v_profile.account_id is not null then jsonb_build_object(
        'handle', v_profile.github_handle,
        'languages', to_jsonb(v_profile.top_languages),
        'repositories', v_profile.repository_count)
      when nullif(btrim(v_github->>'user_name'), '') is not null then jsonb_build_object(
        'handle', btrim(v_github->>'user_name'))
    end
  );
end;
$$;
revoke execute on function public.account_status(uuid) from public, anon, authenticated, service_role;
grant execute on function public.account_status(uuid) to service_role;

notify pgrst, 'reload schema';

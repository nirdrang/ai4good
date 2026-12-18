-- A volunteer with no public code has no top languages, so an empty list is now a real import.
alter table public.volunteer_profiles
  drop constraint volunteer_profiles_top_languages_present,
  add constraint volunteer_profiles_top_languages_present check (
    cardinality(top_languages) = 0 or public.text_array_entries_all_populated(top_languages)
  );

comment on table public.volunteer_profiles is
  'The volunteer GitHub onboarding import, written in the same transaction as the account. The values are the linked account''s public GitHub stats, read by the complete-signup edge function.';

create or replace function public.complete_signup(
  p_account_id uuid,
  p_account_type text,
  p_organization_name text,
  p_acknowledgment_text_version text,
  p_ip inet,
  p_github_handle text default null,
  p_github_top_languages text[] default null,
  p_github_repository_count integer default null,
  p_github_contribution_summary text default null,
  p_signer_name text default null,
  p_signer_title text default null,
  p_authority_attestation text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account_type public.account_type;
  v_organization_id uuid := null;
  v_github_handle text := btrim(p_github_handle, E' \t\n\r\013\f');
  v_contribution_summary text := btrim(p_github_contribution_summary, E' \t\n\r\013\f');
begin
  if p_account_type = 'platform_admin' then
    raise exception
      'complete_signup refuses account type platform_admin: a platform administrator is provisioned, never self-signed-up'
      using errcode = '42501';
  end if;

  if p_account_type is null or p_account_type not in ('ngo', 'volunteer') then
    raise exception 'complete_signup refuses account type %: public signup offers ngo or volunteer',
      coalesce(p_account_type, '<null>')
      using errcode = '22023';
  end if;

  v_account_type := p_account_type::public.account_type;

  if v_account_type = 'ngo' and (p_organization_name is null or length(btrim(p_organization_name)) = 0) then
    raise exception 'complete_signup refuses an NGO completion with no organisation name'
      using errcode = '22023';
  end if;

  if v_account_type = 'ngo' and (p_signer_title is null or p_authority_attestation is null) then
    raise exception 'complete_signup refuses an NGO completion without the signer title and the authority attestation'
      using errcode = '22023';
  end if;

  if v_account_type = 'volunteer' and p_organization_name is not null then
    raise exception 'complete_signup refuses an organisation name on a volunteer completion: one account holds exactly one global type'
      using errcode = '22023';
  end if;

  if v_account_type = 'volunteer' then
    if v_github_handle is null or length(v_github_handle) = 0 then
      raise exception
        'complete_signup refuses a volunteer completion with no linked GitHub handle: linking a GitHub account is required to complete volunteer signup'
        using errcode = '42501';
    end if;

    if not exists (
      select 1
        from auth.identities
       where user_id = p_account_id
         and provider = 'github'
         and identity_data->>'user_name' = v_github_handle
    ) then
      raise exception
        'complete_signup refuses volunteer %: no GitHub identity with handle % is linked to this auth user',
        p_account_id, v_github_handle
        using errcode = '42501';
    end if;

    if p_github_top_languages is null then
      raise exception
        'complete_signup refuses a volunteer completion whose imported top languages are missing'
        using errcode = '22023';
    end if;

    if cardinality(p_github_top_languages) > 0
       and not public.text_array_entries_all_populated(p_github_top_languages) then
      raise exception
        'complete_signup refuses a volunteer completion whose imported top languages contain a null or blank entry: a list of empty slots is not a list of languages'
        using errcode = '22023';
    end if;

    if p_github_repository_count is null or p_github_repository_count < 0 then
      raise exception
        'complete_signup refuses a volunteer completion whose imported repository count is missing or negative'
        using errcode = '22023';
    end if;

    if v_contribution_summary is null or length(v_contribution_summary) = 0 then
      raise exception
        'complete_signup refuses a volunteer completion whose imported contribution summary is missing, empty or whitespace-only'
        using errcode = '22023';
    end if;
  else
    if p_github_handle is not null
       or p_github_top_languages is not null
       or p_github_repository_count is not null
       or p_github_contribution_summary is not null then
      raise exception
        'complete_signup refuses GitHub import parameters on a % completion: the GitHub link and its onboarding import belong to volunteer signup',
        v_account_type
        using errcode = '22023';
    end if;
  end if;

  begin
    insert into public.accounts (id, account_type)
    values (p_account_id, v_account_type);
  exception
    when unique_violation then
      raise exception 'complete_signup refuses %: this account has already completed signup', p_account_id
        using errcode = '23505';
  end;

  if v_account_type = 'ngo' then
    insert into public.organizations (name)
    values (btrim(p_organization_name))
    returning id into v_organization_id;

    perform set_config('app.actor_account_id', p_account_id::text, true);

    insert into public.org_memberships (org_id, account_id, role)
    values (v_organization_id, p_account_id, 'admin');
  end if;

  if v_account_type = 'volunteer' then
    insert into public.volunteer_profiles (
      account_id, github_handle, top_languages, repository_count, contribution_summary
    )
    values (
      p_account_id,
      v_github_handle,
      p_github_top_languages,
      p_github_repository_count,
      v_contribution_summary
    );
  end if;

  insert into public.acknowledgments (
    account_id, kind, ip, text_version, signer_name, signer_title, authority_attestation
  )
  values (
    p_account_id,
    'platform_tos_and_promise',
    p_ip,
    p_acknowledgment_text_version,
    p_signer_name,
    p_signer_title,
    p_authority_attestation
  );

  return jsonb_build_object(
    'account_id', p_account_id,
    'account_type', v_account_type,
    'organization_id', v_organization_id
  );
end;
$$;
revoke execute on function public.complete_signup(uuid, text, text, text, inet, text, text[], integer, text, text, text, text) from public;
grant execute on function public.complete_signup(uuid, text, text, text, inet, text, text[], integer, text, text, text, text) to service_role;


create or replace function public.account_status(p_account_id uuid)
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
        'repositories', v_profile.repository_count,
        'contributions', v_profile.contribution_summary)
      when nullif(btrim(v_github->>'user_name'), '') is not null then jsonb_build_object(
        'handle', btrim(v_github->>'user_name'))
    end
  );
end;
$$;
revoke execute on function public.account_status(uuid) from public, anon, authenticated, service_role;
grant execute on function public.account_status(uuid) to service_role;

notify pgrst, 'reload schema';

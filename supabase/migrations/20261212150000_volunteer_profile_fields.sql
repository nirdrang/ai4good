alter table public.volunteer_profiles
  add column skills text[] not null default '{}',
  add column availability_hours_per_week integer
    constraint volunteer_profiles_availability_sane check (availability_hours_per_week between 1 and 168),
  add column bio text
    constraint volunteer_profiles_bio_sane check (bio ~ '[^[:space:]]' and char_length(bio) <= 1000),
  add column profile_updated_at timestamptz;

create table public.volunteer_profile_causes (
  account_id uuid not null references public.volunteer_profiles (account_id) on delete cascade,
  label text not null references public.cause_labels (label),
  primary key (account_id, label)
);

revoke all on table public.volunteer_profile_causes from anon, authenticated, service_role;
alter table public.volunteer_profile_causes enable row level security;

create function public.volunteer_profile_answer(p_account_id uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'skills', to_jsonb(p.skills),
    'causes', coalesce((
      select jsonb_agg(c.label order by c.label)
        from public.volunteer_profile_causes c where c.account_id = p.account_id
    ), '[]'::jsonb),
    'availabilityHoursPerWeek', p.availability_hours_per_week,
    'bio', p.bio
  )
  from public.volunteer_profiles p
  where p.account_id = p_account_id;
$$;
revoke execute on function public.volunteer_profile_answer(uuid) from public, anon, authenticated, service_role;

create function public.set_volunteer_profile(
  p_account_id uuid,
  p_skills text[],
  p_causes text[],
  p_availability_hours_per_week integer,
  p_bio text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type public.account_type;
  v_skills text[];
  v_causes text[];
  v_unknown text;
begin
  perform public.assert_account_active(p_account_id);

  select account_type into v_type from public.accounts where id = p_account_id;
  if v_type is null then
    raise exception 'set_volunteer_profile refuses %: no account has completed signup for this user', p_account_id
      using errcode = '42501', detail = 'no-account';
  end if;
  if v_type <> 'volunteer' then
    raise exception 'set_volunteer_profile refuses account type %: only a volunteer edits a volunteer profile', v_type
      using errcode = '42501', detail = 'not-a-volunteer';
  end if;
  perform 1 from public.volunteer_profiles where account_id = p_account_id for update;
  if not found then
    raise exception 'set_volunteer_profile refuses %: the volunteer has no linked GitHub profile', p_account_id
      using errcode = '55000', detail = 'volunteer-not-linked';
  end if;

  select array_agg(regexp_replace(s, '^[[:space:]]+|[[:space:]]+$', '', 'g') order by n) into v_skills
    from unnest(p_skills) with ordinality as u(s, n);
  if v_skills is null or cardinality(v_skills) > 20
     or exists (select 1 from unnest(v_skills) s where s is null or s = '' or char_length(s) > 40)
     or (select count(distinct lower(s)) from unnest(v_skills) s) <> cardinality(v_skills) then
    raise exception 'set_volunteer_profile refuses the skills: between 1 and 20 distinct entries of at most 40 characters'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  if p_availability_hours_per_week is null or p_availability_hours_per_week not between 1 and 168 then
    raise exception 'set_volunteer_profile refuses the availability: a whole number of hours a week from 1 to 168'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  if p_bio is not null and (p_bio !~ '[^[:space:]]' or char_length(p_bio) > 1000) then
    raise exception 'set_volunteer_profile refuses the bio: blank or longer than 1000 characters'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  select coalesce(array_agg(distinct c), '{}') into v_causes from unnest(coalesce(p_causes, '{}')) c;
  if exists (select 1 from unnest(v_causes) c where c is null) then
    raise exception 'set_volunteer_profile refuses an empty cause'
      using errcode = '22023', detail = 'unknown-cause';
  end if;
  select c into v_unknown from unnest(v_causes) c
   where not exists (select 1 from public.cause_labels l where l.label = c)
   order by c limit 1;
  if v_unknown is not null then
    raise exception 'set_volunteer_profile refuses the cause %: causes are chosen from the existing labels only', v_unknown
      using errcode = '22023', detail = 'unknown-cause';
  end if;

  update public.volunteer_profiles
     set skills = v_skills,
         availability_hours_per_week = p_availability_hours_per_week,
         bio = p_bio,
         profile_updated_at = clock_timestamp()
   where account_id = p_account_id;

  delete from public.volunteer_profile_causes where account_id = p_account_id;
  insert into public.volunteer_profile_causes (account_id, label)
  select p_account_id, c from unnest(v_causes) c;

  return public.volunteer_profile_answer(p_account_id);
end;
$$;
revoke execute on function public.set_volunteer_profile(uuid, text[], text[], integer, text) from public, anon, authenticated, service_role;
grant execute on function public.set_volunteer_profile(uuid, text[], text[], integer, text) to service_role;

create function public.volunteer_profile(p_account_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_profile jsonb;
begin
  if not exists (select 1 from public.accounts where id = p_account_id and account_type = 'volunteer') then
    return null;
  end if;
  v_profile := public.volunteer_profile_answer(p_account_id);
  if v_profile is null then return null; end if;
  return v_profile || jsonb_build_object(
    'causeOptions', coalesce((select jsonb_agg(label order by label) from public.cause_labels), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.volunteer_profile(uuid) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_profile(uuid) to service_role;

notify pgrst, 'reload schema';

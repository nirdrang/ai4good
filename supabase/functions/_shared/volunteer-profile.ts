import {
  integerField,
  isRecord,
  refuseWrite,
  type AccountWriteRouteInput,
  type WriteRouteDecision,
} from './write-routes.ts';

const PROFILE_BODY_KEYS: ReadonlySet<string> = new Set(['skills', 'causes', 'availabilityHoursPerWeek', 'bio']);
const MAX_SKILLS = 20;
const MAX_SKILL_LENGTH = 40;
const MAX_BIO_LENGTH = 1000;
const MAX_HOURS_PER_WEEK = 168;
const EDGE_SPACE = /^[\s\u001c-\u001f\u0085]+|[\s\u001c-\u001f\u0085]+$/g;

function trimSpace(text: string): string {
  return text.replace(EDGE_SPACE, '');
}

export type VolunteerProfileArgs = {
  readonly p_account_id: string;
  readonly p_skills: readonly string[];
  readonly p_causes: readonly string[];
  readonly p_availability_hours_per_week: number;
  readonly p_bio: string | null;
};

export type VolunteerProfile = {
  skills: string[];
  causes: string[];
  availabilityHoursPerWeek: number | null;
  bio: string | null;
};

function stringList(value: unknown): string[] | null {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string') ? value : null;
}

function skillsProblem(skills: readonly string[]): string | null {
  if (skills.length === 0) return 'name at least one skill';
  if (skills.length > MAX_SKILLS) return `name at most ${MAX_SKILLS} skills`;
  if (skills.some((skill) => skill === '')) return 'a skill cannot be blank';
  if (skills.some((skill) => [...skill].length > MAX_SKILL_LENGTH)) return `a skill is at most ${MAX_SKILL_LENGTH} characters`;
  if (new Set(skills.map((skill) => skill.toLowerCase())).size !== skills.length) return 'each skill is named once';
  return null;
}

export function decideVolunteerProfile(input: AccountWriteRouteInput): WriteRouteDecision<VolunteerProfileArgs> {
  const extras = Object.keys(input.body).filter((key) => !PROFILE_BODY_KEYS.has(key));
  if (extras.length > 0) {
    return refuseWrite('invalid-request', 400, `the profile does not accept ${extras.join(', ')} — it takes skills, causes, availabilityHoursPerWeek and bio only`);
  }
  const rawSkills = stringList(input.body.skills);
  if (rawSkills === null) return refuseWrite('invalid-request', 400, 'skills must be a list of text');
  const skills = rawSkills.map(trimSpace);
  const problem = skillsProblem(skills);
  if (problem !== null) return refuseWrite('invalid-request', 400, `the skills are refused: ${problem}`);

  const causes = input.body.causes === undefined ? [] : stringList(input.body.causes);
  if (causes === null) return refuseWrite('invalid-request', 400, 'causes must be a list of cause labels');

  const hours = integerField(input.body.availabilityHoursPerWeek);
  if (hours === null || hours < 1 || hours > MAX_HOURS_PER_WEEK) {
    return refuseWrite('invalid-request', 400, `availabilityHoursPerWeek must be a whole number of hours from 1 to ${MAX_HOURS_PER_WEEK}`);
  }

  const rawBio = input.body.bio ?? null;
  if (rawBio !== null && typeof rawBio !== 'string') return refuseWrite('invalid-request', 400, 'bio must be text');
  const bio = rawBio === null || trimSpace(rawBio) === '' ? null : rawBio;
  if (bio !== null && [...bio].length > MAX_BIO_LENGTH) {
    return refuseWrite('invalid-request', 400, `the bio is at most ${MAX_BIO_LENGTH} characters`);
  }

  return {
    ok: true,
    args: {
      p_account_id: input.caller.id,
      p_skills: skills,
      p_causes: [...new Set(causes)],
      p_availability_hours_per_week: hours,
      p_bio: bio,
    },
  };
}

export function renderVolunteerProfile(value: unknown): VolunteerProfile {
  const row = isRecord(value) ? value : {};
  return {
    skills: stringList(row.skills) ?? [],
    causes: stringList(row.causes) ?? [],
    availabilityHoursPerWeek: integerField(row.availabilityHoursPerWeek),
    bio: typeof row.bio === 'string' ? row.bio : null,
  };
}

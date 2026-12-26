function githubIdentityData(user: unknown): Record<string, unknown>[] {
  if (typeof user !== 'object' || user === null) return [];
  const identities = (user as { identities?: unknown }).identities;
  if (!Array.isArray(identities)) return [];

  const found: Record<string, unknown>[] = [];
  for (const identity of identities) {
    if (typeof identity !== 'object' || identity === null) continue;
    const record = identity as { provider?: unknown; identity_data?: unknown };
    if (record.provider !== 'github') continue;
    const data = record.identity_data;
    if (typeof data !== 'object' || data === null) continue;
    found.push(data as Record<string, unknown>);
  }
  return found;
}

export function extractGithubHandle(user: unknown): string | null {
  for (const data of githubIdentityData(user)) {
    const handle = data.user_name;
    if (typeof handle === 'string' && handle.trim() !== '') return handle.trim();
  }
  return null;
}

const GITHUB_USER_ID = /^[1-9][0-9]*$/;

export function extractGithubUserId(user: unknown): string | null {
  for (const data of githubIdentityData(user)) {
    for (const candidate of [data.provider_id, data.sub]) {
      if (typeof candidate === 'string' && GITHUB_USER_ID.test(candidate)) return candidate;
    }
  }
  return null;
}

export function extractGithubHandle(user: unknown): string | null {
  if (typeof user !== 'object' || user === null) return null;
  const identities = (user as { identities?: unknown }).identities;
  if (!Array.isArray(identities)) return null;

  for (const identity of identities) {
    if (typeof identity !== 'object' || identity === null) continue;
    const record = identity as { provider?: unknown; identity_data?: unknown };
    if (record.provider !== 'github') continue;
    const data = record.identity_data;
    if (typeof data !== 'object' || data === null) continue;
    const handle = (data as { user_name?: unknown }).user_name;
    if (typeof handle === 'string' && handle.trim() !== '') return handle.trim();
  }
  return null;
}

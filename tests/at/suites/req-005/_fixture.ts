import { createFixtureAdapter as needsAdapter } from '../req-003/_fixture.ts';
export const requirement = 'req-005' as const;
export function createFixtureAdapter(opts: Parameters<typeof needsAdapter>[0]) {
  const inner = needsAdapter(opts);
  return { ...inner, sut: { publishing: { needs: inner.sut.needs, organizations: inner.organizations } } };
}

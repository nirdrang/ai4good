import { createFixtureAdapter as needsAdapter } from '../req-003/_fixture.ts';
export const requirement = 'req-007' as const;
export function createFixtureAdapter(opts: Parameters<typeof needsAdapter>[0]) {
  const inner = needsAdapter(opts);
  return { ...inner, sut: { matching: { needs: inner.sut.needs, organizations: inner.organizations } } };
}

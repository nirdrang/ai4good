import { createFixtureAdapter as discoveryAdapter } from '../req-004/_fixture.ts';
export const requirement = 'req-005' as const;
export function createFixtureAdapter(opts: Parameters<typeof discoveryAdapter>[0]) {
  const inner = discoveryAdapter(opts);
  return { ...inner, sut: { publishing: { needs: inner.sut.discovery, organizations: inner.organizations, discovery: inner.sut.discovery } } };
}

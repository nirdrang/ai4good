import { createLiveAdapter as needsAdapter } from "../req-003/_live.ts";
export const requirement = "req-014" as const;
export async function createLiveAdapter(opts: Parameters<typeof needsAdapter>[0]) {
  const inner = await needsAdapter(opts);
  return { ...inner, sut: { needs: { ...inner.sut.needs, organizations: inner.organizations } } };
}

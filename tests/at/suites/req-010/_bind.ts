import { bindSuite } from '../../harness/registry.ts';
export { AtPending } from '../../harness/registry.ts';
export const { atTest } = bindSuite({ requirement: 'req-010', sut: 'needs' });

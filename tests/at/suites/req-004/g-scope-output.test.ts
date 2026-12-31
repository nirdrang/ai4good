import { expect } from 'vitest';
import { atTest } from './_bind.ts';
import { AWAITED, awaiting } from './_pending.ts';
import { scopeDecompositionProblems } from './_source-absences.ts';

atTest('AT-004.24', 'the initial backlog does not decompose Discovery output directly', {
  default: async ({ open }) => {
    await open();
    expect(scopeDecompositionProblems()).toEqual([]);
    await awaiting(AWAITED.backlogDerivation)();
  },
});

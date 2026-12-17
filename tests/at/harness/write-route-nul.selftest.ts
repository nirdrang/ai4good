import { describe, expect, it } from 'vitest';

import { holdsNul } from '../../../supabase/functions/_shared/write-routes.ts';

describe('holdsNul', () => {
  it('finds a NUL character in any string, key, array item or nested object of a request body', () => {
    expect(holdsNul({ bio: 'a\u0000b' })).toBe(true);
    expect(holdsNul({ skills: ['Python', 'Go\u0000'] })).toBe(true);
    expect(holdsNul({ file: { name: 'brief\u0000.pdf' } })).toBe(true);
    expect(holdsNul({ ['key\u0000']: 1 })).toBe(true);
  });

  it('passes ordinary text, a typed backslash-u0000, numbers, booleans and null', () => {
    expect(holdsNul({ bio: 'Data work\\u0000 in Haifa', hours: 6, open: true, note: null, skills: [] })).toBe(false);
  });
});

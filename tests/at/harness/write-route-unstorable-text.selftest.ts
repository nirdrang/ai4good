import { describe, expect, it } from 'vitest';

import { holdsUnstorableText } from '../../../supabase/functions/_shared/write-routes.ts';

describe('holdsUnstorableText', () => {
  it('finds a NUL character in any string, key, array item or nested object of a request body', () => {
    expect(holdsUnstorableText({ bio: 'a\u0000b' })).toBe(true);
    expect(holdsUnstorableText({ skills: ['Python', 'Go\u0000'] })).toBe(true);
    expect(holdsUnstorableText({ file: { name: 'brief\u0000.pdf' } })).toBe(true);
    expect(holdsUnstorableText({ ['key\u0000']: 1 })).toBe(true);
  });

  it('finds a lone half of a surrogate pair', () => {
    expect(holdsUnstorableText({ bio: 'a\ud800b' })).toBe(true);
    expect(holdsUnstorableText({ bio: 'a\udc00' })).toBe(true);
  });

  it('passes ordinary text, emoji, a typed backslash-u0000, numbers, booleans and null', () => {
    expect(holdsUnstorableText({ bio: 'Data work\\u0000 in Haifa 🍲 שלום', hours: 6, open: true, note: null, skills: [] })).toBe(false);
  });

  it('answers for a body nested deeper than the call stack', () => {
    const depth = 200_000;
    const deep = JSON.parse(`${'['.repeat(depth)}"x\\u0000"${']'.repeat(depth)}`) as unknown;
    expect(holdsUnstorableText({ extra: deep })).toBe(true);
  });

  it('answers for an array wider than the argument limit', () => {
    expect(holdsUnstorableText({ skills: [...Array.from({ length: 2_000_000 }, () => 'Go'), 'x\u0000'] })).toBe(true);
  });
});

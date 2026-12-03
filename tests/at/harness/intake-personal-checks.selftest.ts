import { describe, expect, it } from 'vitest';

import { fieldCheck } from '../../../src/components/project-intake/model.ts';

const CASES: [string, string[], string?][] = [
  ['We feed 500-1000 families each month', []], ['Between 10000-20000 visitors', []], ['Budget 100000-250000', []],
  ['Range 100-2000', []], ['Started on 15.03.2024', []], ['Started on 15-03-2024', []], ['Ran 2024-03-15 - 2024-04-15', []],
  ['Dates 01.02.2025 - 28.02.2025', []], ['Open 09.00 - 11.30 (120 volunteers)', []], ['Sessions 09.00 - 11.30 2024 onwards', []],
  ['In 2023 2024 we served', []], ['Open 18.00-21.30', []], ['Open 09.00 - 11.30 and 13.00 - 15.00', []], ['Range 1,000 - 2,000', []],
  ['Charity 1234567', []], ['2019-2024', []],
  ['Call 9123-4567', ['a phone number']], ['Call 555-1234', ['a phone number']], ['Call 07700 900123', ['a phone number']],
  ['Ring 06.12.34.56.78', ['a phone number']], ['Phone +44 20 7946 0958', ['a phone number']], ['Call (555) 123-4567', ['a phone number']],
  ['40 people on the street need help', []], ['Our 3 volunteers drive vans', []], ['Our 2 nurses and Dr Smith help', [], 'Dr Smith'],
  ['We meet at Kensington Gardens', [], ''], ['Lives at 12 Lower Upper Kensington Park Road', ['a street address']],
  ['She lives at 12 baker street', ['a street address']], ['Flat at 4 Elm Grove', ['a street address']], ['At 7 Rose Crescent', ['a street address']],
  ['Meet at 14 Mill Lane', ['a street address']], ['9 Acacia Drive', ['a street address']], ['Email dana@x.org', ['an email address']],
  ['Maria Lopez helps', [], 'Maria Lopez'],
  ['Open 2019-2024, reviewed on 2024-05-12. Charity number 1234567.', []],
  ['Started on 15.03.2024.', []],
  ['Call 555-1234.', ['a phone number']],
];

describe('intake personal-detail checks', () => {
  for (const [text, contacts, name] of CASES) {
    it(text, () => {
      const got = fieldCheck(text);
      expect(got.contacts).toEqual(contacts);
      if (name !== undefined) expect(got.name).toBe(name);
    });
  }
});

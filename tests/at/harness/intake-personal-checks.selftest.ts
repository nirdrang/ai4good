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
  ['Annual report (2019-2024)', []], ['Reviewed (2024-05-12)', []], ['Open (09.00-11.30)', []], ['Meals (1000-2000)', []],
  ['Charity (1234567)', []], ['On 2024.05.12', []], ['On 2024-05-12 10:30', []], ['IDs 1234567 - 1234568', []],
  ['We served 500-1000 meals on 12-05-2024 during (09.00-11.30).', []], ['Between 500-20000 people', []],
  ['Call 01234 - 567890', ['a phone number']], ['Call (212) 555\u20110198', ['a phone number']], ['Call 020\u00a07946\u00a00321', ['a phone number']],
  ['At 20 Martin Luther King Jr. Boulevard', ['a street address'], ''], ['At 14 maple court', ['a street address']],
  ['At 12A Rose Way', ['a street address']], ['At 12 St. Mary Way', ['a street address']],
  ['At 12 King’s Road', ['a street address']], ['At 12 St Mary’s Way', ['a street address']],
  ['José García helps', [], 'José García'],
  ['We meet at 14 maple drive', ['a street address']], ['Post to 3 OAK CLOSE, then call', ['a street address']],
  ['Our 3 volunteers drive vans', []], ['Our 12 drivers close the kitchen', []],
  ['It is a 10 minute drive', []], ['Volunteers travel 3 miles each way', []], ['Our 3 sites close at noon', []],
  ['Parcels go to 14 maple drive in bristol', ['a street address']], ['Parcels go to 14 MAPLE DRIVE', ['a street address']],
  ['Parcels go to 12 baker st', ['a street address']], ['Parcels go to 3 elm sq', ['a street address']],
  ['Parcels go to 9 park pl', ['a street address']], ['Parcels go to 14 maple st.', ['a street address']],
  ['We deliver to 14 maple drive every week', ['a street address']], ['Meet at 2 church place on mondays', ['a street address']],
  ['Our 3 volunteers drive to the clinic', []], ['Our 3 volunteers drive the van', []], ['Our 4 nurses drive at night', []], ['All 20 volunteers drive each weekend', []], ['Our 3 coaches place each child in a group', []], ['We deliver to 14 maple drive and the depot', ['a street address']], ['Drop off at 5 market square today', ['a street address']], ['We need 3 people to drive for us', []], ['Our 2 helpers want to drive with us', []], ['We meet at 14 kings drive', ['a street address']], ['We meet at 2 james place near the clinic', ['a street address']], ['Our 4 nurses  drive at night', []], ['Our 3 people drive every week', []], ['Our 4 staff drive at night', []], ['We deliver to 14 maple drive tomorrow', ['a street address']],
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

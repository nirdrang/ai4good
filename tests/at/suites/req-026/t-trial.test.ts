import { atTest, AtPending } from './_bind.ts';


const TRIAL = 'The NGO trial screens have not been built.';

atTest('AT-026.43', 'the NGO trial card and the building card', async () => { throw new AtPending('AT-026.43', 'sut-missing', TRIAL); });
atTest('AT-026.44', 'the NGO reports a problem or sends the app back', async () => { throw new AtPending('AT-026.44', 'sut-missing', TRIAL); });
atTest('AT-026.45', 'the NGO says the app works for it', async () => { throw new AtPending('AT-026.45', 'sut-missing', TRIAL); });
atTest('AT-026.46', "the NGO's reports and their states", async () => { throw new AtPending('AT-026.46', 'sut-missing', TRIAL); });
atTest('AT-026.47', 'the build stages on the NGO progress page', async () => { throw new AtPending('AT-026.47', 'sut-missing', TRIAL); });

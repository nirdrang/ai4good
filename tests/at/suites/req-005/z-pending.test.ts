import { atTest, AtPending } from './_bind.ts';

const pending = (id: string, detail: string) => async () => {
  throw new AtPending(id, 'sut-missing', detail);
};
const lifecycle = 'The project lifecycle states are parked with the lifecycle engine.';
const policy = 'The repository visibility and license policy has not landed.';
const publish = 'The publish gates and the publish and unpublish steps have no tests yet.';
const review = "The founder's background review has not landed.";

atTest('AT-005.19', 'the published page and card carry the latest confirmed revision', pending('AT-005.19', lifecycle));
atTest('AT-005.21', 'a confirmed edit reaches the page and an unconfirmed edit never does', pending('AT-005.21', lifecycle));
atTest('AT-005.05', 'no visibility control and no license selector is offered', pending('AT-005.05', policy));
atTest('AT-005.05b', 'visibility stays public and the license stays MIT under a forbidden mutation', pending('AT-005.05b', policy));
atTest('AT-005.07', 'an unvetted NGO cannot publish', pending('AT-005.07', publish));
atTest('AT-005.20', 'only the owning NGO publishes', pending('AT-005.20', publish));
atTest('AT-005.08', 'publishing needs no credit deposit', pending('AT-005.08', publish));
atTest('AT-005.09', 'publishing moves scoped to open in one step', pending('AT-005.09', publish));
atTest('AT-005.10', 'a published project is open and matchable at once', pending('AT-005.10', publish));
atTest('AT-005.11', 'the NGO never sees an under-review state', pending('AT-005.11', publish));
atTest('AT-005.13', 'a background-review return carries its reason note', pending('AT-005.13', review));
atTest('AT-005.14', 'a republish is open again with no new review item', pending('AT-005.14', review));
atTest('AT-005.15', 'unpublishing before consent returns the project to scoped', pending('AT-005.15', publish));
atTest('AT-005.16', 'unpublishing releases a pending match', pending('AT-005.16', publish));
atTest('AT-005.17', 'unpublishing is unavailable after consent', pending('AT-005.17', publish));

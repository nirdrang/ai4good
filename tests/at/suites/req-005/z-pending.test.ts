import { atTest, AtPending } from "./_bind.ts";

const publishPending = (id: string) => async () => {
  throw new AtPending(id, "sut-missing", "Publishing a project has not landed.");
};

atTest(
  "AT-005.19",
  "the published page and card show the latest confirmed Discovery document",
  publishPending("AT-005.19"),
);
atTest(
  "AT-005.21",
  "a confirmed edit reaches the page, an unconfirmed one never does, and the card shows no edit marker",
  publishPending("AT-005.21"),
);
atTest("AT-005.07", "an unvetted NGO cannot publish", publishPending("AT-005.07"));
atTest("AT-005.20", "only the owning NGO publishes", publishPending("AT-005.20"));
atTest("AT-005.08", "publishing needs no credit deposit", publishPending("AT-005.08"));
atTest("AT-005.09", "publishing moves scoped to open in one step", publishPending("AT-005.09"));
atTest(
  "AT-005.10",
  "a published project is open and matchable at once with no new review item",
  publishPending("AT-005.10"),
);
atTest("AT-005.11", "the NGO never sees an under-review state", publishPending("AT-005.11"));
atTest("AT-005.12", "a scoped project never expires", publishPending("AT-005.12"));
atTest(
  "AT-005.13",
  "a return to scoped by the background review carries its reason note",
  publishPending("AT-005.13"),
);
atTest(
  "AT-005.14",
  "a republish is open at once with no new review item",
  publishPending("AT-005.14"),
);
atTest(
  "AT-005.15",
  "unpublishing before consent returns the project to scoped",
  publishPending("AT-005.15"),
);
atTest(
  "AT-005.16",
  "unpublishing releases a pending match invitation",
  publishPending("AT-005.16"),
);
atTest(
  "AT-005.17",
  "unpublishing is unavailable after volunteer consent",
  publishPending("AT-005.17"),
);

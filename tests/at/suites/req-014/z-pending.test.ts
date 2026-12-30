import { atTest, AtPending } from "./_bind.ts";

const dashboardPending = (id: string) => async () => {
  throw new AtPending(
    id,
    "sut-missing",
    "The full volunteer dashboard, completion credit and the reputation absences have not landed.",
  );
};

atTest(
  "AT-014.01",
  "the dashboard shows exactly the current projects with their per-project details",
  dashboardPending("AT-014.01"),
);
atTest(
  "AT-014.02",
  "no other volunteer's data appears in any dashboard section",
  dashboardPending("AT-014.02"),
);
atTest(
  "AT-014.03",
  "no public reputation primitive exists on any public surface",
  dashboardPending("AT-014.03"),
);
atTest(
  "AT-014.04",
  "completion credit events are durable, append-only and tamper-evident",
  dashboardPending("AT-014.04"),
);
atTest(
  "AT-014.05",
  "each completion records its event and a private credit earned confirmation",
  dashboardPending("AT-014.05"),
);
atTest(
  "AT-014.06",
  "no satisfaction modal at completion and no admin aggregate",
  dashboardPending("AT-014.06"),
);
atTest(
  "AT-014.07",
  "the volunteer never sees their own satisfaction scores",
  dashboardPending("AT-014.07"),
);

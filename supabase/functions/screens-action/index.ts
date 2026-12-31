import { writeRoute } from "../_shared/edge.ts";
import { decideScreensAction, renderScreensAction } from "../_shared/screens/routes.ts";

// prettier-ignore
Deno.serve(writeRoute({
  name: "screens-action",
  decide: decideScreensAction,
  render: renderScreensAction,
}));

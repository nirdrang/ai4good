import { writeRoute } from "../_shared/edge.ts";
import { decideProjectCredit, renderProjectCredit } from "../_shared/project-credit.ts";

Deno.serve(
  writeRoute({
    name: "move-project-credit",
    decide: decideProjectCredit,
    render: renderProjectCredit,
  }),
);

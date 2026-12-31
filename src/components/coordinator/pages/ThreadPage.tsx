import { PageHeading } from "../parts";
import type { ThreadId } from "../port";
import { useCoordinator } from "../state";

export function ThreadPage({ tid }: { tid: ThreadId }) {
  const { world } = useCoordinator();
  const thread = world.threads.find((t) => t.id === tid);
  return <PageHeading>{thread ? thread.title : "This thread is not in the project"}</PageHeading>;
}

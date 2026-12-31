import { PageHeading } from "../parts";
import { useCoordinator } from "../state";

export function NgoHome() {
  const { world } = useCoordinator();
  return <PageHeading>Hi {world.project.ngo}</PageHeading>;
}

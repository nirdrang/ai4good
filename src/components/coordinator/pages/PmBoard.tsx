import { useCoordinator } from "../state";
import { Board } from "./Board";

export function PmBoard() {
  const { world } = useCoordinator();
  return <Board board={world.pm} />;
}

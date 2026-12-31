import { useCoordinator } from "../state";
import { Board } from "./Board";

export function DevBoard() {
  const { world } = useCoordinator();
  return <Board board={world.dev} />;
}

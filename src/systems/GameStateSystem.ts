import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { NationComponent } from "../components/NationComponent";
import { PLAYER_NATION_ID } from "../constants";

export type GameState = "title" | "playing" | "paused" | "win" | "lose";

export class GameStateSystem extends System {
  readonly priority = 0;

  private _state: GameState = "title";

  get state(): GameState {
    return this._state;
  }

  get isPaused(): boolean {
    return this._state === "paused";
  }

  startGame(): void {
    this._state = "playing";
  }

  pause(): void {
    if (this._state === "playing") this._state = "paused";
  }

  resume(): void {
    if (this._state === "paused") this._state = "playing";
  }

  togglePause(): void {
    if (this._state === "playing") this.pause();
    else if (this._state === "paused") this.resume();
  }

  setWin(): void {
    this._state = "win";
  }

  setLose(): void {
    this._state = "lose";
  }

  update(world: World, _delta: number): void {
    // 勝敗確定後は判定しない
    if (this._state === "win" || this._state === "lose") return;
    if (this._state !== "playing") return;

    const nations = world.query(NationComponent);
    let playerAlive = false;
    let enemyAliveCount = 0;

    for (const n of nations) {
      const nc = n.getComponent(NationComponent);
      if (!nc.alive) continue;

      if (nc.nationId === PLAYER_NATION_ID) {
        playerAlive = true;
      } else {
        enemyAliveCount++;
      }
    }

    if (!playerAlive) {
      this._state = "lose";
      console.log("[GameState] LOSE");
      return;
    }

    if (enemyAliveCount === 0) {
      this._state = "win";
      console.log("[GameState] WIN");
    }
  }
}

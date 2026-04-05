import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import {
  SYSTEM_PRIORITY,
  FOOD_PENALTY_SOLDIER_INTERVAL,
  FOOD_PENALTY_SOLDIER_AMOUNT,
  FOOD_PENALTY_POPULATION_INTERVAL,
  FOOD_PENALTY_POPULATION_AMOUNT,
} from "../constants";

/**
 * 食料不足（food === 0）が続いた場合に
 * 兵士・人口を漸減させる System。
 */
export class FoodPenaltySystem extends System {
  readonly priority = SYSTEM_PRIORITY.FOOD_PENALTY;

  /**
   * 国ごとの食料不足継続タイマー。
   * key: nationId, value: { soldierTimer, populationTimer }
   */
  private _timers = new Map<
    number,
    {
      soldierTimer: number;
      populationTimer: number;
    }
  >();

  update(world: World, delta: number): void {
    const nations = world.query(NationComponent, ResourceComponent);

    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      const resource = entity.getComponent(ResourceComponent);

      if (!nation.alive) continue;

      // 食料が足りている場合はタイマーリセット
      if (resource.food > 0) {
        this._timers.delete(nation.nationId);
        continue;
      }

      // 食料不足：タイマーを進める
      if (!this._timers.has(nation.nationId)) {
        this._timers.set(nation.nationId, {
          soldierTimer: 0,
          populationTimer: 0,
        });
      }

      const timer = this._timers.get(nation.nationId)!;
      timer.soldierTimer += delta;
      timer.populationTimer += delta;

      // 兵士の減少
      if (timer.soldierTimer >= FOOD_PENALTY_SOLDIER_INTERVAL) {
        timer.soldierTimer -= FOOD_PENALTY_SOLDIER_INTERVAL;
        resource.soldiers = Math.max(0, resource.soldiers - FOOD_PENALTY_SOLDIER_AMOUNT);
      }

      // 人口の減少
      if (timer.populationTimer >= FOOD_PENALTY_POPULATION_INTERVAL) {
        timer.populationTimer -= FOOD_PENALTY_POPULATION_INTERVAL;
        resource.population = Math.max(0, resource.population - FOOD_PENALTY_POPULATION_AMOUNT);

        if (nation.isPlayer) {
          console.warn(`[FoodPenaltySystem] 食料不足！人口が減少しました: ${resource.population}`);
        }
      }
    }
  }
}

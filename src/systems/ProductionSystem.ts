import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { PositionComponent } from "../components/PositionComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { ProductionComponent } from "../components/ProductionComponent";
import { TargetComponent } from "../components/TargetComponent";
import { LevelComponent } from "../components/LevelComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import {
  SYSTEM_PRIORITY,
  FOOD_CONSUMPTION_PER_SOLDIER,
  FOOD_CONSUMPTION_PER_POPULATION,
} from "../constants";

/**
 * 建物の定期生産を処理する System。
 * 生産物を直接 Nation のリソースに加算する。
 * また食料の維持コストも毎フレーム計算する。
 */
export class ProductionSystem extends System {
  readonly priority = SYSTEM_PRIORITY.PRODUCTION;

  update(world: World, delta: number): void {
    this._processProduction(world, delta);
    this._processFoodConsumption(world, delta);
  }

  // -------------------------------------------------------
  // 建物の生産処理
  // -------------------------------------------------------

  private _processProduction(world: World, delta: number): void {
    const buildings = world.query(
      BuildingComponent,
      ProductionComponent,
      OwnerComponent,
      TargetComponent,
      LevelComponent
    );

    for (const entity of buildings) {
      const prod = entity.getComponent(ProductionComponent);
      const owner = entity.getComponent(OwnerComponent);
      const target = entity.getComponent(TargetComponent);
      const level = entity.getComponent(LevelComponent);

      if (prod.kind === "none") continue;

      prod.timer += delta;
      if (prod.timer < prod.interval) continue;
      prod.timer -= prod.interval;

      // レベルに応じた生産量
      const amount = prod.amount * level.level;

      // ターゲットの Nation にリソースを加算
      const nationId = owner.nationId;
      const resource = this._getNationResource(world, nationId);
      if (!resource) continue;

      switch (prod.kind) {
        case "gold":
          resource.gold += amount;
          break;
        case "food":
          resource.food += amount;
          break;
        case "soldiers":
          resource.soldiers += amount;
          break;
        case "population":
          resource.population += amount;
          break;
      }
    }
  }

  // -------------------------------------------------------
  // 食料の維持コスト（毎フレーム）
  // -------------------------------------------------------

  private _processFoodConsumption(world: World, delta: number): void {
    const nations = world.query(NationComponent, ResourceComponent);

    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      const resource = entity.getComponent(ResourceComponent);

      if (!nation.alive) continue;

      const consumption =
        resource.soldiers * FOOD_CONSUMPTION_PER_SOLDIER * delta +
        resource.population * FOOD_CONSUMPTION_PER_POPULATION * delta;

      resource.food = Math.max(0, resource.food - consumption);
    }
  }

  // -------------------------------------------------------
  // ユーティリティ
  // -------------------------------------------------------

  private _getNationResource(world: World, nationId: number): ResourceComponent | undefined {
    const nations = world.query(NationComponent, ResourceComponent);
    for (const e of nations) {
      if (e.getComponent(NationComponent).nationId === nationId) {
        return e.getComponent(ResourceComponent);
      }
    }
    return undefined;
  }
}

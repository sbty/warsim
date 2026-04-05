import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { CultureComponent } from "../components/CultureComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { LevelComponent } from "../components/LevelComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import {
  SYSTEM_PRIORITY,
  POPULATION_TO_OFFICIALS,
  CULTURE_TO_MAX_BUILDING_LEVEL,
} from "../constants";

/**
 * 人口に応じて将軍・内政官数を更新し、
 * 文化レベルと施設最大レベルを再計算する System。
 */
export class CultureSystem extends System {
  readonly priority = SYSTEM_PRIORITY.CULTURE;

  /** 更新間隔（秒）：毎フレーム計算は不要 */
  private _timer = 0;
  private readonly _interval = 1.0;

  update(world: World, delta: number): void {
    this._timer += delta;
    if (this._timer < this._interval) return;
    this._timer = 0;

    this._updateCulture(world);
  }

  // -------------------------------------------------------
  // 文化レベルの更新
  // -------------------------------------------------------

  private _updateCulture(world: World): void {
    const nations = world.query(NationComponent, ResourceComponent, CultureComponent);

    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      const resource = entity.getComponent(ResourceComponent);
      const culture = entity.getComponent(CultureComponent);

      if (!nation.alive) continue;

      // 人口から将軍・内政官数を決定
      const officials = this._calcOfficials(resource.population);
      culture.generals = officials.generals;
      culture.officials = officials.officials;

      // 文化レベル = 将軍数 + 内政官数
      culture.cultureLevel = culture.generals + culture.officials;

      // 施設最大レベルを更新
      const newMaxLevel = this._calcMaxBuildingLevel(culture.cultureLevel);
      culture.maxBuildingLevel = newMaxLevel;

      // 既存建物の maxLevel を更新
      this._updateBuildingMaxLevels(world, nation.nationId, newMaxLevel);
    }
  }

  // -------------------------------------------------------
  // 人口 → 将軍・内政官数
  // -------------------------------------------------------

  private _calcOfficials(population: number): { generals: number; officials: number } {
    let result = POPULATION_TO_OFFICIALS[0]!;

    for (const entry of POPULATION_TO_OFFICIALS) {
      if (population >= entry.population) {
        result = entry;
      }
    }

    return { generals: result.generals, officials: result.officials };
  }

  // -------------------------------------------------------
  // 文化レベル → 施設最大レベル
  // -------------------------------------------------------

  private _calcMaxBuildingLevel(cultureLevel: number): number {
    let maxLevel = 1;

    for (const entry of CULTURE_TO_MAX_BUILDING_LEVEL) {
      if (cultureLevel >= entry.cultureLevel) {
        maxLevel = entry.maxBuildingLevel;
      }
    }

    return maxLevel;
  }

  // -------------------------------------------------------
  // 既存建物の maxLevel を更新
  // -------------------------------------------------------

  private _updateBuildingMaxLevels(world: World, nationId: number, newMaxLevel: number): void {
    const buildings = world.query(BuildingComponent, OwnerComponent, LevelComponent);

    for (const entity of buildings) {
      const owner = entity.getComponent(OwnerComponent);
      if (owner.nationId !== nationId) continue;

      const level = entity.getComponent(LevelComponent);
      level.maxLevel = newMaxLevel;

      // 現在レベルが上限を超えていたら切り下げ
      if (level.level > newMaxLevel) {
        level.level = newMaxLevel;
      }
    }
  }
}

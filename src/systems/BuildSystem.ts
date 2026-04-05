import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { Entity } from "../ecs/Entity";
import { PositionComponent } from "../components/PositionComponent";
import { TileTypeComponent } from "../components/TileTypeComponent";
import { TerritoryComponent } from "../components/TerritoryComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { RangeComponent } from "../components/RangeComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { ProductionComponent } from "../components/ProductionComponent";
import { TargetComponent } from "../components/TargetComponent";
import { LevelComponent } from "../components/LevelComponent";
import { ExclusionRangeComponent } from "../components/ExclusionRangeComponent";
import { RenderComponent } from "../components/RenderComponent";
import { WallComponent } from "../components/WallComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { CultureComponent } from "../components/CultureComponent";
import {
  BuildingType,
  BUILDING_ICONS,
  BUILDING_COST,
  LEVELUP_COST,
  BUILDABLE_TILE_TYPES,
  OUTPOST_EXCLUSION,
  OUTPOST_REACH_MIN,
  OUTPOST_REACH_MAX,
  INITIAL_WALL_HP,
  OUTPOST_BUILD_RANGE,
  NATION_COLORS,
  SYSTEM_PRIORITY,
} from "../constants";
import { ProductionKind } from "../components/ProductionComponent";

// ── 建物ごとの生産設定 ────────────────────────────────
const PRODUCTION_CONFIG: Record<
  BuildingType,
  { kind: ProductionKind; baseAmount: number; interval: number }
> = {
  [BuildingType.Farm]: { kind: "food", baseAmount: 10, interval: 5 },
  [BuildingType.Shop]: { kind: "gold", baseAmount: 15, interval: 5 },
  [BuildingType.Barracks]: { kind: "soldiers", baseAmount: 5, interval: 8 },
  [BuildingType.House]: { kind: "population", baseAmount: 8, interval: 10 },
  [BuildingType.Outpost]: { kind: "none", baseAmount: 0, interval: 0 },
};

/** BuildSystem が外部（UISystem）へ返す建築可否チェック結果 */
export type BuildCheckResult = { ok: true } | { ok: false; reason: string };

/**
 * 建物の建築・レベルアップ・破棄を担う System。
 * UISystem からのリクエストを処理する。
 */
export class BuildSystem extends System {
  readonly priority = SYSTEM_PRIORITY.BUILD;

  // -------------------------------------------------------
  // update（毎フレームは何もしない。リクエスト駆動）
  // -------------------------------------------------------
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  update(_world: World, _delta: number): void {
    /* no-op */
  }

  // -------------------------------------------------------
  // 建築可否チェック（UISystem から呼ぶ）
  // -------------------------------------------------------

  canBuild(
    world: World,
    nationId: number,
    tx: number,
    ty: number,
    buildingType: BuildingType
  ): BuildCheckResult {
    // ── デバッグログ ──
    console.log(
      `[BuildSystem] canBuild nationId=${nationId} tx=${tx} ty=${ty} type=${buildingType}`
    );

    // 1. タイル種別チェック
    const tileEntity = this._getTileAt(world, tx, ty);
    console.log(`[BuildSystem] tileEntity=${tileEntity?.id ?? "none"}`);
    if (!tileEntity) return { ok: false, reason: "タイルが存在しません" };

    const tileType = tileEntity.tryGetComponent(TileTypeComponent);
    console.log(`[BuildSystem] tileType=${tileType?.tileType ?? "none"}`);
    if (!tileType || !BUILDABLE_TILE_TYPES.has(tileType.tileType)) {
      return { ok: false, reason: "建築不可能な地形です" };
    }

    // 2. 既に建物が存在するか
    const existingBuilding = this._getBuildingAt(world, tx, ty);
    console.log(`[BuildSystem] existingBuilding=${existingBuilding?.id ?? "none"}`);
    if (existingBuilding) {
      return { ok: false, reason: "既に建物があります" };
    }

    // 3. 軍資金チェック
    const resource = this._getNationResource(world, nationId);
    console.log(
      `[BuildSystem] gold=${resource?.gold ?? "none"} cost=${BUILDING_COST[buildingType]}`
    );
    if (!resource) return { ok: false, reason: "国が見つかりません" };

    const cost = BUILDING_COST[buildingType];
    if (resource.gold < cost) {
      return { ok: false, reason: `軍資金が不足しています（必要: ${cost}）` };
    }

    // 4. 建築範囲チェック
    if (buildingType === BuildingType.Outpost) {
      const result = this._checkOutpostRange(world, nationId, tx, ty);
      console.log(`[BuildSystem] outpostRange=${JSON.stringify(result)}`);
      return result;
    } else {
      const result = this._checkNormalBuildRange(world, nationId, tx, ty);
      console.log(`[BuildSystem] normalRange=${JSON.stringify(result)}`);
      return result;
    }
  }

  // -------------------------------------------------------
  // 建築実行
  // -------------------------------------------------------

  build(
    world: World,
    nationId: number,
    tx: number,
    ty: number,
    buildingType: BuildingType,
    targetEntityId: number
  ): Entity | null {
    const check = this.canBuild(world, nationId, tx, ty, buildingType);
    if (!check.ok) {
      console.warn(`[BuildSystem] build 失敗: ${check.reason}`);
      return null;
    }

    // 軍資金消費
    const resource = this._getNationResource(world, nationId);
    if (!resource) return null;
    resource.gold -= BUILDING_COST[buildingType];

    // 文化レベルから最大レベルを取得
    const maxLevel = this._getMaxBuildingLevel(world, nationId);

    // 生産設定
    const config = PRODUCTION_CONFIG[buildingType];
    const color = NATION_COLORS[nationId] ?? "#ffffff";

    // Entity 生成
    const entity = world.createEntity();
    entity
      .addComponent(new PositionComponent(tx, ty))
      .addComponent(new OwnerComponent(nationId))
      .addComponent(new BuildingComponent(buildingType))
      .addComponent(new LevelComponent(1, maxLevel))
      .addComponent(new TargetComponent(targetEntityId))
      .addComponent(new RenderComponent(color, BUILDING_ICONS[buildingType]));

    if (config.kind !== "none") {
      entity.addComponent(new ProductionComponent(config.kind, config.baseAmount, config.interval));
    }

    // 拠点専用コンポーネント
    if (buildingType === BuildingType.Outpost) {
      entity
        .addComponent(new WallComponent(INITIAL_WALL_HP / 2, INITIAL_WALL_HP / 2))
        .addComponent(new RangeComponent(OUTPOST_BUILD_RANGE))
        .addComponent(new ExclusionRangeComponent(OUTPOST_EXCLUSION));
    }

    console.log(`[BuildSystem] 建築完了: ${buildingType} at (${tx},${ty}) nation=${nationId}`);
    return entity;
  }

  // -------------------------------------------------------
  // レベルアップ
  // -------------------------------------------------------

  canLevelUp(world: World, buildingEntityId: number, nationId: number): BuildCheckResult {
    const entity = world.getEntity(buildingEntityId);
    if (!entity) return { ok: false, reason: "建物が見つかりません" };

    const level = entity.tryGetComponent(LevelComponent);
    const owner = entity.tryGetComponent(OwnerComponent);
    if (!level || !owner) return { ok: false, reason: "不正な建物です" };
    if (owner.nationId !== nationId) return { ok: false, reason: "自国の建物ではありません" };

    // 文化レベル上限チェック
    const maxLevel = this._getMaxBuildingLevel(world, nationId);
    if (level.level >= maxLevel) {
      return { ok: false, reason: `文化レベルが不足しています（現上限: Lv${maxLevel}）` };
    }
    if (!level.canLevelUp) {
      return { ok: false, reason: "最大レベルに達しています" };
    }

    const cost = LEVELUP_COST[level.level] ?? 999999;
    const resource = this._getNationResource(world, nationId);
    if (!resource || resource.gold < cost) {
      return { ok: false, reason: `軍資金不足（必要: ${cost}）` };
    }

    return { ok: true };
  }

  levelUp(world: World, buildingEntityId: number, nationId: number): boolean {
    const check = this.canLevelUp(world, buildingEntityId, nationId);
    if (!check.ok) {
      console.warn(`[BuildSystem] levelUp 失敗: ${check.reason}`);
      return false;
    }

    const entity = world.getEntity(buildingEntityId)!;
    const level = entity.getComponent(LevelComponent);
    const resource = this._getNationResource(world, nationId)!;

    const cost = LEVELUP_COST[level.level] ?? 0;
    resource.gold -= cost;
    level.level += 1;

    // 生産量をレベルに応じてスケール
    const prod = entity.tryGetComponent(ProductionComponent);
    if (prod) {
      const config = PRODUCTION_CONFIG[entity.getComponent(BuildingComponent).buildingType];
      prod.amount = config.baseAmount * level.level;
    }

    console.log(`[BuildSystem] レベルアップ: entity=${buildingEntityId} → Lv${level.level}`);
    return true;
  }

  // -------------------------------------------------------
  // 建物の破棄
  // -------------------------------------------------------

  demolish(world: World, buildingEntityId: number, nationId: number): boolean {
    const entity = world.getEntity(buildingEntityId);
    if (!entity) return false;

    const owner = entity.tryGetComponent(OwnerComponent);
    if (!owner || owner.nationId !== nationId) return false;

    world.destroyEntity(buildingEntityId);
    console.log(`[BuildSystem] 破棄: entity=${buildingEntityId}`);
    return true;
  }

  // -------------------------------------------------------
  // ターゲット変更
  // -------------------------------------------------------

  changeTarget(
    world: World,
    buildingEntityId: number,
    nationId: number,
    newTargetEntityId: number
  ): boolean {
    const entity = world.getEntity(buildingEntityId);
    if (!entity) return false;

    const owner = entity.tryGetComponent(OwnerComponent);
    if (!owner || owner.nationId !== nationId) return false;

    const target = entity.tryGetComponent(TargetComponent);
    if (!target) return false;

    target.targetEntityId = newTargetEntityId;
    return true;
  }

  // -------------------------------------------------------
  // 指定国の城・拠点一覧を返す（UISystem / AISystem で使用）
  // -------------------------------------------------------

  getOwnedBases(world: World, nationId: number): Entity[] {
    const result: Entity[] = [];

    // 城
    const castles = world.query(PositionComponent, OwnerComponent, WallComponent);
    for (const e of castles) {
      if (e.getComponent(OwnerComponent).nationId === nationId) {
        // BuildingComponent を持たない → 城
        if (!e.hasComponent(BuildingComponent)) result.push(e);
      }
    }

    // 拠点
    const outposts = world.query(PositionComponent, OwnerComponent, BuildingComponent);
    for (const e of outposts) {
      const b = e.getComponent(BuildingComponent);
      const o = e.getComponent(OwnerComponent);
      if (o.nationId === nationId && b.buildingType === BuildingType.Outpost) {
        result.push(e);
      }
    }

    return result;
  }

  // -------------------------------------------------------
  // 内部：建築範囲チェック（一般建物）
  // -------------------------------------------------------

private _checkNormalBuildRange(
  world: World,
  nationId: number,
  tx: number,
  ty: number
): BuildCheckResult {
  const bases = this.getOwnedBases(world, nationId);

  for (const base of bases) {
    const pos = base.getComponent(PositionComponent);
    const range = base.getComponent(RangeComponent);
    const dist = this._euclidean(pos.col, pos.row, tx, ty); // ✅ 修正
    if (dist <= range.range) return { ok: true };
  }

  return { ok: false, reason: "建築範囲外です（城または拠点から離れすぎています）" };
}

private _checkOutpostRange(
  world: World,
  nationId: number,
  tx: number,
  ty: number
): BuildCheckResult {
  const bases = this.getOwnedBases(world, nationId);

  for (const base of bases) {
    const pos = base.getComponent(PositionComponent);
    const dist = this._euclidean(pos.col, pos.row, tx, ty); // ✅ 修正
    if (dist <= OUTPOST_EXCLUSION) {
      return {
        ok: false,
        reason: `既存の城/拠点から ${OUTPOST_EXCLUSION} タイル以内には建てられません`,
      };
    }
  }

  for (const base of bases) {
    const pos = base.getComponent(PositionComponent);
    const dist = this._euclidean(pos.col, pos.row, tx, ty); // ✅ 修正
    if (dist >= OUTPOST_REACH_MIN && dist <= OUTPOST_REACH_MAX) {
      return { ok: true };
    }
  }
 
  return {
    ok: false,
    reason: `拠点は城/拠点から ${OUTPOST_REACH_MIN}〜${OUTPOST_REACH_MAX} タイルの位置に建てる必要があります`,
  };
}

  // -------------------------------------------------------
  // 内部ユーティリティ
  // -------------------------------------------------------

  private _getTileAt(world: World, tx: number, ty: number): Entity | undefined {
    for (const entity of world.entities) {
      const pos = entity.tryGetComponent(PositionComponent);
      if (!pos || pos.col !== tx || pos.row !== ty) continue;
      if (entity.hasComponent(TileTypeComponent)) return entity;
    }
    return undefined;
  }

  _getBuildingAt(world: World, tx: number, ty: number): Entity | undefined {
    const buildings = world.query(PositionComponent, BuildingComponent);
    for (const entity of buildings) {
      const pos = entity.getComponent(PositionComponent);
      if (pos.col === tx && pos.row === ty) return entity;
    }
    return undefined;
  }

  private _getNationResource(world: World, nationId: number): ResourceComponent | undefined {
    const nations = world.query(NationComponent, ResourceComponent);
    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      if (nation.nationId === nationId) {
        return entity.getComponent(ResourceComponent);
      }
    }
    return undefined;
  }

  private _getMaxBuildingLevel(world: World, nationId: number): number {
    const nations = world.query(NationComponent, CultureComponent);
    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      if (nation.nationId === nationId) {
        return entity.getComponent(CultureComponent).maxBuildingLevel;
      }
    }
    return 1;
  }

  private _euclidean(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
  }
}

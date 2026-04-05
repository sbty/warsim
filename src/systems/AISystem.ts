import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { Entity } from "../ecs/Entity";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { PositionComponent } from "../components/PositionComponent";
import { TargetComponent } from "../components/TargetComponent";
import { TerritoryComponent } from "../components/TerritoryComponent";
import { WallComponent } from "../components/WallComponent";
import { LevelComponent } from "../components/LevelComponent"; // ← require を import に
import { BuildSystem } from "./BuildSystem";
import {
  BuildingType,
  BUILDING_COST,
  LEVELUP_COST,
  SYSTEM_PRIORITY,
} from "../constants";

/** AI が判断を行う間隔（秒） */
const AI_THINK_INTERVAL = 3.0;

/** 兵士がこの数を超えたら拠点展開を検討する */
const AI_OUTPOST_SOLDIER_THRESHOLD = 40;

/** gold がこの数を超えたらレベルアップを検討する */
const AI_LEVELUP_GOLD_THRESHOLD = 200;

/** food がこの値を下回ったら農場優先 */
const AI_FOOD_LOW_THRESHOLD = 50;

/** soldiers がこの値を下回ったら兵舎優先 */
const AI_SOLDIERS_LOW_THRESHOLD = 20;

export class AISystem extends System {
  readonly priority = SYSTEM_PRIORITY.AI;

  private _buildSystem: BuildSystem;

  /** nationId → 次に思考するまでの残り時間 */
  private _timers = new Map<number, number>();

  constructor(buildSystem: BuildSystem) {
    super();
    this._buildSystem = buildSystem;
  }

  update(world: World, delta: number): void {
    const nations = world.query(NationComponent, ResourceComponent); // ← 1つに統一

    for (const nationEntity of nations) {
      const nc = nationEntity.getComponent(NationComponent);
      if (nc.isPlayer || !nc.alive) continue;

      // タイマー更新
      const prev = this._timers.get(nc.nationId) ?? 0;
      const next = prev + delta;
      if (next < AI_THINK_INTERVAL) {
        this._timers.set(nc.nationId, next);
        continue;
      }
      // リセット（ランダムずらしで全AI同時思考を避ける）
      this._timers.set(nc.nationId, Math.random() * 1.0);

      const rc = nationEntity.getComponent(ResourceComponent);
      this._think(world, nc, rc);
    }
  }

  // ──────────────────────────────────────────────
  // メイン思考ルーティン
  // ──────────────────────────────────────────────

  private _think(world: World, nc: NationComponent, rc: ResourceComponent): void {
    // 1. 食料危機 → 農場
    if (rc.food < AI_FOOD_LOW_THRESHOLD) {
      if (this._tryBuild(world, nc, rc, BuildingType.Farm)) return;
    }

    // 2. 兵士不足 → 兵舎
    if (rc.soldiers < AI_SOLDIERS_LOW_THRESHOLD) {
      if (this._tryBuild(world, nc, rc, BuildingType.Barracks)) return;
    }

    // 3. 拠点展開
    if (rc.soldiers >= AI_OUTPOST_SOLDIER_THRESHOLD) {
      if (this._tryBuildOutpost(world, nc, rc)) return;
    }

    // 4. 拠点ターゲット更新
    this._updateOutpostTargets(world, nc);

    // 5. 余剰gold でレベルアップ検討
    if (rc.gold >= AI_LEVELUP_GOLD_THRESHOLD) {
      if (this._tryLevelUp(world, nc, rc)) return;
    }

    // 6. 余剰goldで建物を増やす
    const buildOrder: BuildingType[] = [
      BuildingType.Farm,
      BuildingType.Shop,
      BuildingType.House,
      BuildingType.Barracks,
    ];
    for (const type of buildOrder) {
      if (this._tryBuild(world, nc, rc, type)) return;
    }
  }

  // ──────────────────────────────────────────────
  // 建築試行（城・拠点周辺の空きタイルを探す）
  // ──────────────────────────────────────────────

  private _tryBuild(
    world: World,
    nc: NationComponent,
    rc: ResourceComponent,
    type: BuildingType
  ): boolean {
    const cost = BUILDING_COST[type];
    if (rc.gold < cost) return false;

    const tile = this._findBuildableTile(world, nc.nationId, type);
    if (!tile) return false;

    const entity = this._buildSystem.build(
      world,
      nc.nationId,
      tile.col,
      tile.row,
      type,
      -1
    );
    if (entity) {
      console.log(`[AISystem] nationId=${nc.nationId} 建築: ${type} @ (${tile.col}, ${tile.row})`);
    }
    return entity !== null;
  }

  // ──────────────────────────────────────────────
  // 拠点建築（敵城に向かう方向に建てる）
  // ──────────────────────────────────────────────

  private _tryBuildOutpost(world: World, nc: NationComponent, rc: ResourceComponent): boolean {
    if (rc.gold < BUILDING_COST[BuildingType.Outpost]) return false;

    const castle = this._getCastle(world, nc.nationId);
    if (!castle) return false;

    const castlePos = castle.getComponent(PositionComponent);
    const enemyCastle = this._getNearestEnemyCastle(world, nc.nationId, castlePos);
    if (!enemyCastle) return false;

    const enemyPos = enemyCastle.getComponent(PositionComponent);

    const tile = this._findOutpostTile(world, nc.nationId, castlePos, enemyPos);
    if (!tile) return false;

    const entity = this._buildSystem.build(
      world,
      nc.nationId,
      tile.col,
      tile.row,
      BuildingType.Outpost,
      enemyCastle.id
    );

    if (entity) {
      console.log(`[AISystem] nationId=${nc.nationId} 拠点建築 @ (${tile.col}, ${tile.row})`);
    }
    return entity !== null;
  }

  // ──────────────────────────────────────────────
  // 拠点のターゲット更新
  // ──────────────────────────────────────────────

  private _updateOutpostTargets(world: World, nc: NationComponent): void {
    const outposts = world.query(
      BuildingComponent,
      OwnerComponent,
      TargetComponent,
      PositionComponent
    );

    for (const outpost of outposts) {
      const bc = outpost.getComponent(BuildingComponent);
      if (bc.buildingType !== BuildingType.Outpost) continue;

      const oc = outpost.getComponent(OwnerComponent);
      if (oc.nationId !== nc.nationId) continue;

      const tc = outpost.getComponent(TargetComponent);

      if (tc.targetEntityId !== -1) {
        const dest = world.getEntity(tc.targetEntityId);
        if (dest) {
          const destOwner = dest.tryGetComponent(OwnerComponent); // ← tryGetComponent に変更
          if (destOwner && destOwner.nationId !== nc.nationId) continue;
        }
      }

      const outpostPos = outpost.getComponent(PositionComponent);
      const target = this._getNearestEnemyBase(world, nc.nationId, outpostPos);
      if (!target) continue;

      this._buildSystem.changeTarget(world, outpost.id, nc.nationId, target.id);

      const tPos = target.getComponent(PositionComponent);
      console.log(
        `[AISystem] nationId=${nc.nationId} 拠点(${outpostPos.col},${outpostPos.row})` +
          ` → ターゲット(${tPos.col},${tPos.row})`
      );
    }
  }

  // ──────────────────────────────────────────────
  // レベルアップ試行
  // ──────────────────────────────────────────────

  private _tryLevelUp(world: World, nc: NationComponent, rc: ResourceComponent): boolean {
    const buildings = world.query(BuildingComponent, OwnerComponent);

    const priority: BuildingType[] = [
      BuildingType.Barracks,
      BuildingType.Farm,
      BuildingType.Shop,
      BuildingType.House,
    ];

    for (const targetType of priority) {
      for (const building of buildings) {
        const oc = building.getComponent(OwnerComponent);
        if (oc.nationId !== nc.nationId) continue;

        const bc = building.getComponent(BuildingComponent);
        if (bc.buildingType !== targetType) continue;

        // ✅ import した LevelComponent を型パラメータとして渡す
        const lc = building.tryGetComponent(LevelComponent);
        if (!lc) continue;

        const cost = LEVELUP_COST[lc.level]; // ✅ 型エラー解消
        if (cost === undefined) continue;    // 最大レベル
        if (rc.gold < cost) continue;

        // ⚠️ BuildSystem のレベルアップメソッド名を要確認
        // 現在は levelUp() と仮定（BuildSystem.ts を確認してください）
        const success = this._buildSystem.levelUp(world, building.id, nc.nationId);
        if (success) {
          console.log(
            `[AISystem] nationId=${nc.nationId} レベルアップ: ${targetType} id=${building.id}`
          );
          return true;
        }
      }
    }
    return false;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：建築可能タイルを探す
  // ──────────────────────────────────────────────

  private _findBuildableTile(
    world: World,
    nationId: number,
    _type: BuildingType
  ): PositionComponent | null {
    const territories = world.query(TerritoryComponent, PositionComponent);
    const occupied = this._getOccupiedTiles(world);
    const candidates: PositionComponent[] = [];

    for (const t of territories) {
      const tc = t.getComponent(TerritoryComponent);
      if (!tc.isSoleClaimed || tc.soleOwnerId !== nationId) continue;

      const pos = t.getComponent(PositionComponent);
      const key = `${pos.col},${pos.row}`;
      if (occupied.has(key)) continue;

      candidates.push(pos);
    }

    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：拠点建築候補タイルを探す（敵方向）
  // ──────────────────────────────────────────────

  private _findOutpostTile(
    world: World,
    nationId: number,
    from: PositionComponent,
    toward: PositionComponent
  ): PositionComponent | null {
    const territories = world.query(TerritoryComponent, PositionComponent);
    const occupied = this._getOccupiedTiles(world);

    const dx = toward.col - from.col;
    const dy = toward.row - from.row;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist === 0) return null;
    const ux = dx / dist;
    const uy = dy / dist;

    let bestTile: PositionComponent | null = null;
    let bestScore = -Infinity;

    for (const t of territories) {
      const tc = t.getComponent(TerritoryComponent);
      if (!tc.isSoleClaimed || tc.soleOwnerId !== nationId) continue;
      const pos = t.getComponent(PositionComponent);
      const key = `${pos.col},${pos.row}`;
      if (occupied.has(key)) continue;

      const rx = pos.col - from.col;
      const ry = pos.row - from.row;
      const score = rx * ux + ry * uy;

      if (score > bestScore) {
        bestScore = score;
        bestTile = pos;
      }
    }

    return bestTile;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：自国の城を取得
  // ──────────────────────────────────────────────

  private _getCastle(world: World, nationId: number): Entity | null {
    const walls = world.query(WallComponent, OwnerComponent, PositionComponent);
    for (const e of walls) {
      if (e.hasComponent(BuildingComponent)) continue;
      const oc = e.getComponent(OwnerComponent);
      if (oc.nationId === nationId) return e;
    }
    return null;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：最寄りの敵城を取得
  // ──────────────────────────────────────────────

  private _getNearestEnemyCastle(
    world: World,
    nationId: number,
    from: PositionComponent
  ): Entity | null {
    const walls = world.query(WallComponent, OwnerComponent, PositionComponent);
    let nearest: Entity | null = null;
    let nearestDist = Infinity;

    for (const e of walls) {
      if (e.hasComponent(BuildingComponent)) continue;
      const oc = e.getComponent(OwnerComponent);
      if (oc.nationId === nationId) continue;

      const pos = e.getComponent(PositionComponent);
      const d = this._dist(from, pos);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }
    return nearest;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：最寄りの敵拠点または敵城を取得
  // ──────────────────────────────────────────────

  private _getNearestEnemyBase(
    world: World,
    nationId: number,
    from: PositionComponent
  ): Entity | null {
    const candidates = world.query(OwnerComponent, PositionComponent);
    let nearest: Entity | null = null;
    let nearestDist = Infinity;

    for (const e of candidates) {
      const oc = e.getComponent(OwnerComponent);
      if (oc.nationId === nationId) continue;

      const isCastle = e.hasComponent(WallComponent) && !e.hasComponent(BuildingComponent);
      const isOutpost =
        e.hasComponent(BuildingComponent) &&
        e.getComponent(BuildingComponent).buildingType === BuildingType.Outpost;

      if (!isCastle && !isOutpost) continue;

      const pos = e.getComponent(PositionComponent);
      const d = this._dist(from, pos);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = e;
      }
    }
    return nearest;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：建物が建っているタイルの Set を返す
  // ──────────────────────────────────────────────

  private _getOccupiedTiles(world: World): Set<string> {
    const occupied = new Set<string>();

    const buildings = world.query(BuildingComponent, PositionComponent);
    for (const b of buildings) {
      const pos = b.getComponent(PositionComponent);
      occupied.add(`${pos.col},${pos.row}`);
    }

    const walls = world.query(WallComponent, PositionComponent);
    for (const w of walls) {
      const pos = w.getComponent(PositionComponent);
      occupied.add(`${pos.col},${pos.row}`);
    }

    return occupied;
  }

  // ──────────────────────────────────────────────
  // ヘルパー：ユークリッド距離
  // ──────────────────────────────────────────────

  private _dist(a: PositionComponent, b: PositionComponent): number {
    return Math.sqrt((a.col - b.col) ** 2 + (a.row - b.row) ** 2);
  }
}
import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { PositionComponent } from "../components/PositionComponent";
import { TileTypeComponent } from "../components/TileTypeComponent";
import { RenderComponent } from "../components/RenderComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { CultureComponent } from "../components/CultureComponent";
import { WallComponent } from "../components/WallComponent";
import { RangeComponent } from "../components/RangeComponent";
import {
  NATION_COUNT,
  PLAYER_NATION_ID,
  NATION_COLORS,
  NATION_NAMES,
  CASTLE_MIN_DISTANCE,
  INITIAL_GOLD,
  INITIAL_FOOD,
  INITIAL_POPULATION,
  INITIAL_SOLDIERS,
  INITIAL_WALL_HP,
  CASTLE_BUILD_RANGE,
  BUILDABLE_TILE_TYPES,
  SYSTEM_PRIORITY,
} from "../constants";

/**
 * NationEntity と CastleEntity を生成・配置する System。
 * init() で一度だけ実行する。
 */
export class NationSetupSystem extends System {
  readonly priority = SYSTEM_PRIORITY.NATION_SETUP;

  /**
   * nationId → CastleEntity の PositionComponent を引ける Map。
   * 他 System（TerritorySystem など）から参照する。
   */
  readonly castlePositions = new Map<number, { col: number; row: number }>();

  /**
   * nationId → NationEntity ID
   */
  readonly nationEntityIds = new Map<number, number>();

  override init(world: World): void {
    const positions = this._pickCastlePositions(world);
    this._createNations(world, positions);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  update(_world: World, _delta: number): void {
    /* 配置は init() で完了 */
  }

  // -------------------------------------------------------
  // 城の配置座標を決定
  // -------------------------------------------------------

  private _pickCastlePositions(world: World): Array<{ col: number; row: number }> {
    // 建築可能タイルの座標一覧を収集
    const candidates: Array<{ col: number; row: number }> = [];

    for (const entity of world.entities) {
      const tileType = entity.tryGetComponent(TileTypeComponent);
      const pos = entity.tryGetComponent(PositionComponent);
      if (!tileType || !pos) continue;
      if (BUILDABLE_TILE_TYPES.has(tileType.tileType)) {
        candidates.push({ col: pos.col, row: pos.row });
      }
    }

    if (candidates.length < NATION_COUNT) {
      throw new Error("建築可能タイルが不足しています。マップを再生成してください。");
    }

    // シャッフル
    this._shuffle(candidates);

    // 距離条件を満たす座標を NATION_COUNT 個選ぶ
    const chosen: Array<{ col: number; row: number }> = [];

    for (const candidate of candidates) {
      if (chosen.length >= NATION_COUNT) break;

      const tooClose = chosen.some((c) => this._distance(c, candidate) < CASTLE_MIN_DISTANCE);
      if (!tooClose) chosen.push(candidate);
    }

    // 候補が足りなければ最低距離を緩めて再試行（フォールバック）
    if (chosen.length < NATION_COUNT) {
      console.warn("[NationSetupSystem] CASTLE_MIN_DISTANCE が厳しすぎるためフォールバック");
      chosen.length = 0;
      for (const candidate of candidates) {
        if (chosen.length >= NATION_COUNT) break;
        const tooClose = chosen.some((c) => this._distance(c, candidate) < CASTLE_MIN_DISTANCE / 2);
        if (!tooClose) chosen.push(candidate);
      }
    }

    if (chosen.length < NATION_COUNT) {
      throw new Error("城の配置座標が不足しています。");
    }

    return chosen;
  }

  // -------------------------------------------------------
  // NationEntity + CastleEntity の生成
  // -------------------------------------------------------

  private _createNations(world: World, positions: Array<{ col: number; row: number }>): void {
    for (let nationId = 0; nationId < NATION_COUNT; nationId++) {
      const pos = positions[nationId];
      if (!pos) continue;

      const color = NATION_COLORS[nationId] ?? "#ffffff";
      const name = NATION_NAMES[nationId] ?? `国${nationId}`;
      const isPlayer = nationId === PLAYER_NATION_ID;

      // ── NationEntity ────────────────────────────────
      const nationEntity = world.createEntity();
      nationEntity
        .addComponent(new NationComponent(nationId, name, color, isPlayer))
        .addComponent(
          new ResourceComponent(INITIAL_GOLD, INITIAL_FOOD, INITIAL_POPULATION, INITIAL_SOLDIERS)
        )
        .addComponent(new CultureComponent());

      this.nationEntityIds.set(nationId, nationEntity.id);

      // ── CastleEntity ─────────────────────────────────
      const castleEntity = world.createEntity();
      castleEntity
        .addComponent(new PositionComponent(pos.col, pos.row))
        .addComponent(new OwnerComponent(nationId))
        .addComponent(new WallComponent(INITIAL_WALL_HP, INITIAL_WALL_HP))
        .addComponent(new RangeComponent(CASTLE_BUILD_RANGE))
        .addComponent(new RenderComponent(color, "🏯"));

      this.castlePositions.set(nationId, { col: pos.col, row: pos.row });

      // 城が乗るタイルを「城タイル」に上書き（RenderComponent を差し替え）
      this._markCastleTile(world, pos.col, pos.row, color);

      console.log(
        `[NationSetupSystem] Nation[${nationId}] "${name}" Castle at (${pos.col}, ${pos.row})`
      );
    }
  }

  /**
   * 城が配置されたタイルの RenderComponent を差し替えて
   * 国の色で強調表示する。
   */
  private _markCastleTile(world: World, tx: number, ty: number, color: string): void {
    for (const entity of world.entities) {
      const pos = entity.tryGetComponent(PositionComponent);
      if (!pos || pos.col !== tx || pos.row !== ty) continue;
      if (!entity.hasComponent(TileTypeComponent)) continue; // TileEntity のみ

      const render = entity.tryGetComponent(RenderComponent);
      if (render) render.color = color;
      break;
    }
  }

  // -------------------------------------------------------
  // ユーティリティ
  // -------------------------------------------------------

  private _distance(a: { col: number; row: number }, b: { col: number; row: number }): number {
    return Math.sqrt((a.col - b.col) ** 2 + (a.row - b.row) ** 2);
  }

  private _shuffle<T>(arr: T[]): void {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i] as T;
      arr[i] = arr[j] as T;
      arr[j] = tmp;
    }
  }
}

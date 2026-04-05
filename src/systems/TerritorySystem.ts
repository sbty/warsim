import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { PositionComponent } from "../components/PositionComponent";
import { TileTypeComponent } from "../components/TileTypeComponent";
import { TerritoryComponent } from "../components/TerritoryComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { RangeComponent } from "../components/RangeComponent";
import { NationComponent } from "../components/NationComponent";
import { SYSTEM_PRIORITY, BUILDABLE_TILE_TYPES } from "../constants";

/**
 * 城・拠点の建築可能範囲内のタイルに TerritoryComponent を付与し、
 * 支配状況（単独 / 重複）を毎フレーム更新する System。
 *
 * Phase 3 では城のみを範囲源として計算する。
 * Phase 4 以降で拠点も同様に扱う。
 */
export class TerritorySystem extends System {
  readonly priority = SYSTEM_PRIORITY.TERRITORY;

  /**
   * 更新頻度の最適化：毎フレーム全タイルを走査するのは重いため、
   * 一定間隔（0.5秒）ごとに再計算する。
   */
  private _timer = 0;
  private readonly _interval = 0.5; // 秒

  // タイル座標 → TileEntity の高速ルックアップ
  private _tileMap = new Map<string, number>(); // "x,y" → entityId
  private _initialized = false;

  override init(world: World): void {
    this._buildTileMap(world);
    this._recalculate(world);
  }

  update(world: World, delta: number): void {
    this._timer += delta;
    if (this._timer < this._interval) return;
    this._timer = 0;

    // tileMap が未構築ならここで構築（MapGenerationSystem の後に init が走るので通常は不要）
    if (!this._initialized) {
      this._buildTileMap(world);
    }

    this._recalculate(world);
  }

  // -------------------------------------------------------
  // タイルマップ構築
  // -------------------------------------------------------

  private _buildTileMap(world: World): void {
    this._tileMap.clear();

    for (const entity of world.entities) {
      const pos = entity.tryGetComponent(PositionComponent);
      const tileType = entity.tryGetComponent(TileTypeComponent);
      if (!pos || !tileType) continue;
      this._tileMap.set(`${pos.col},${pos.row}`, entity.id);
    }

    this._initialized = true;
  }

  // -------------------------------------------------------
  // 領土の再計算
  // -------------------------------------------------------

  private _recalculate(world: World): void {
    // Step 1：全タイルの TerritoryComponent をリセット
    this._resetAllTerritories(world);

    // Step 2：城・拠点ごとに範囲内タイルへ所有権を付与
    const rangeEntities = world.query(PositionComponent, OwnerComponent, RangeComponent);

    for (const rangeEntity of rangeEntities) {
      const pos = rangeEntity.getComponent(PositionComponent);
      const owner = rangeEntity.getComponent(OwnerComponent);
      const range = rangeEntity.getComponent(RangeComponent);

      // 国が生存しているか確認
      if (!this._isNationAlive(world, owner.nationId)) continue;

      this._claimTiles(world, pos.col, pos.row, owner.nationId, range.range);
    }
  }

  // -------------------------------------------------------
  // 全タイルの TerritoryComponent をリセット
  // -------------------------------------------------------

  private _resetAllTerritories(world: World): void {
    for (const entity of world.entities) {
      if (!entity.hasComponent(TileTypeComponent)) continue;

      const territory = entity.tryGetComponent(TerritoryComponent);
      if (territory) {
        territory.clear();
      }
      // TerritoryComponent がなければこの時点では付与しない
      // （claimTiles 内で遅延付与する）
    }
  }

  // -------------------------------------------------------
  // 指定座標から range タイル以内に所有権を付与
  // -------------------------------------------------------

  private _claimTiles(world: World, cx: number, cy: number, nationId: number, range: number): void {
    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        // チェビシェフ距離（マンハッタン的な正方形範囲）ではなく
        // ユークリッド距離で円形範囲にする
        if (Math.sqrt(dx * dx + dy * dy) > range) continue;

        const tx = cx + dx;
        const ty = cy + dy;

        const entityId = this._tileMap.get(`${tx},${ty}`);
        if (entityId === undefined) continue;

        const entity = world.getEntity(entityId);
        if (!entity) continue;

        // 建築不可タイルも領土表示の対象にする（視覚的一貫性のため）
        if (!entity.hasComponent(TileTypeComponent)) continue;

        // TerritoryComponent を遅延付与
        let territory = entity.tryGetComponent(TerritoryComponent);
        if (!territory) {
          territory = new TerritoryComponent();
          entity.addComponent(territory);
        }

        territory.addOwner(nationId);
      }
    }
  }

  // -------------------------------------------------------
  // 国が生存しているか確認
  // -------------------------------------------------------

  private _isNationAlive(world: World, nationId: number): boolean {
    const nations = world.query(NationComponent);
    for (const entity of nations) {
      const nation = entity.getComponent(NationComponent);
      if (nation.nationId === nationId) return nation.alive;
    }
    return false;
  }
}

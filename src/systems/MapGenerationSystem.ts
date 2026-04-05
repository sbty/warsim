import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { PositionComponent } from "../components/PositionComponent";
import { TileTypeComponent } from "../components/TileTypeComponent";
import { RenderComponent } from "../components/RenderComponent";
import { ValueNoise2D } from "../utils/noise";
import { TileType, TILE_COLORS, MAP_COLS, MAP_ROWS, SYSTEM_PRIORITY } from "../constants";

/**
 * マップをランダム生成して TileEntity を World に追加する System。
 * init() で一度だけ実行し、update() は何もしない。
 */
export class MapGenerationSystem extends System {
  readonly priority = SYSTEM_PRIORITY.MAP_GENERATION;

  /** タイル座標 → Entity ID のルックアップ用 */
  readonly tileIndex = new Map<string, number>();

  private _seed: number;

  constructor(seed?: number) {
    super();
    this._seed = seed ?? (Math.random() * 0xffffffff) | 0;
  }

  override init(world: World): void {
    this._generate(world);
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  update(_world: World, _delta: number): void {
    /* 生成は init() で完了済み。update では何もしない */
  }

  // -------------------------------------------------------
  // 内部：マップ生成
  // -------------------------------------------------------

  private _generate(world: World): void {
    const elevNoise = new ValueNoise2D(this._seed, 256);
    const moistNoise = new ValueNoise2D(this._seed ^ 0xdeadbeef, 256);

    const scale = 0.08; // ノイズのスケール（小さいほど大きな地形）

    for (let y = 0; y < MAP_ROWS; y++) {
      for (let x = 0; x < MAP_COLS; x++) {
        const elev = elevNoise.octave(x * scale, y * scale, 4, 0.5);
        const moist = moistNoise.octave(x * scale, y * scale, 2, 0.5);

        const tileType = this._classify(elev, moist);
        const color = TILE_COLORS[tileType];

        const entity = world.createEntity();
        entity
          .addComponent(new PositionComponent(x, y))
          .addComponent(new TileTypeComponent(tileType))
          .addComponent(new RenderComponent(color));

        this.tileIndex.set(`${x},${y}`, entity.id);
      }
    }

    console.log(`[MapGenerationSystem] Generated ${MAP_COLS * MAP_ROWS} tiles. seed=${this._seed}`);
  }

  /**
   * 標高・湿度からタイル種別を決定。
   *
   * elev（0〜1）:
   *   0.00〜0.30 → 海
   *   0.30〜0.38 → 川（海岸線）
   *   0.38〜0.55 → 平原
   *   0.55〜0.72 → 草原
   *   0.72〜0.85 → 森林（高湿度）or 草原（低湿度）
   *   0.85〜1.00 → 山岳
   */
  private _classify(elev: number, moist: number): TileType {
    if (elev < 0.3) return TileType.Sea;
    if (elev < 0.38) return TileType.River;
    if (elev < 0.55) return TileType.Plain;
    if (elev < 0.72) return TileType.Grass;
    if (elev < 0.85) return moist > 0.5 ? TileType.Forest : TileType.Grass;
    return TileType.Mountain;
  }
}

import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { PositionComponent } from "../components/PositionComponent";
import { TileTypeComponent } from "../components/TileTypeComponent";
import { TerritoryComponent } from "../components/TerritoryComponent";
import { RenderComponent } from "../components/RenderComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { WallComponent } from "../components/WallComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { LevelComponent } from "../components/LevelComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { Camera } from "../utils/Camera";
import { SoldierGroupComponent } from "../components/SoldierGroupComponent";
import { MovementComponent } from "../components/MovementComponent";

import {
  TILE_SIZE,
  MAP_COLS,
  MAP_ROWS,
  SYSTEM_PRIORITY,
  NATION_COLORS,
  TERRITORY_ALPHA,
  BUILD_HIGHLIGHT_ALPHA,
} from "../constants";

export class RenderSystem extends System {
  readonly priority = SYSTEM_PRIORITY.RENDER;

  private readonly _ctx: CanvasRenderingContext2D;
  private readonly _camera: Camera;
  private readonly _canvas: HTMLCanvasElement;

  isPaused = false;

  buildHighlight: {
    cx: number;
    cy: number;
    range: number;
    nationId: number;
  } | null = null;

  constructor(ctx: CanvasRenderingContext2D, camera: Camera, canvas: HTMLCanvasElement) {
    super();
    this._ctx = ctx;
    this._camera = camera;
    this._canvas = canvas;
  }

  update(world: World, _delta: number): void {
    const { _ctx: ctx, _camera: cam, _canvas: canvas } = this;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#2a6496";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const startCol = Math.max(0, Math.floor(cam.x / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(cam.y / TILE_SIZE));
    const endCol = Math.min(MAP_COLS - 1, Math.ceil((cam.x + canvas.width) / TILE_SIZE));
    const endRow = Math.min(MAP_ROWS - 1, Math.ceil((cam.y + canvas.height) / TILE_SIZE));

    this._drawTiles(world, ctx, cam, startCol, startRow, endCol, endRow);
    this._drawTerritory(world, ctx, cam, startCol, startRow, endCol, endRow);
    this._drawBuildHighlight(ctx, cam);
    this._drawBuildings(world, ctx, cam, startCol, startRow, endCol, endRow);
    this._drawCastles(world, ctx, cam, startCol, startRow, endCol, endRow);
    this._drawSoldierGroups(world, ctx, cam); // ✅ 追加
    this._drawHud(world, ctx, cam);

    if (this.isPaused) {
      this._drawPauseOverlay(ctx, canvas);
    }
  }

  // -------------------------------------------------------
  // タイル描画
  // -------------------------------------------------------

  private _drawTiles(
    world: World,
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    startCol: number,
    startRow: number,
    endCol: number,
    endRow: number
  ): void {
    const tiles = world.query(PositionComponent, TileTypeComponent, RenderComponent);

    for (const entity of tiles) {
      const pos = entity.getComponent(PositionComponent);
      const render = entity.getComponent(RenderComponent);

      if (!render.visible) continue;
      if (pos.col < startCol || pos.col > endCol) continue;
      if (pos.row < startRow || pos.row > endRow) continue;

      const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);

      ctx.fillStyle = render.color;
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

      ctx.strokeStyle = "rgba(0,0,0,0.15)";
      ctx.lineWidth = 0.5;
      ctx.strokeRect(sx, sy, TILE_SIZE, TILE_SIZE);
    }
  }

  // -------------------------------------------------------
  // 領土オーバーレイ
  // -------------------------------------------------------

  private _drawTerritory(
    world: World,
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    startCol: number,
    startRow: number,
    endCol: number,
    endRow: number
  ): void {
    const tiles = world.query(PositionComponent, TileTypeComponent, TerritoryComponent);

    for (const entity of tiles) {
      const pos = entity.getComponent(PositionComponent);
      const territory = entity.getComponent(TerritoryComponent);

      if (pos.col < startCol || pos.col > endCol) continue;
      if (pos.row < startRow || pos.row > endRow) continue;
      if (territory.ownerIds.length === 0) continue;
      if (territory.isContested) continue;
      if (!territory.isSoleClaimed) continue;

      const color = NATION_COLORS[territory.soleOwnerId];
      if (!color) continue;

      const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);

      ctx.fillStyle = this._hexToRgba(color, TERRITORY_ALPHA);
      ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

      this._drawTerritoryBorder(world, ctx, pos.col, pos.row, territory.soleOwnerId, sx, sy, color);
    }
  }

  private _drawTerritoryBorder(
    world: World,
    ctx: CanvasRenderingContext2D,
    tx: number,
    ty: number,
    nationId: number,
    sx: number,
    sy: number,
    color: string
  ): void {
    const neighbors = [
      { dx: 0, dy: -1, side: "top" },
      { dx: 0, dy: 1, side: "bottom" },
      { dx: -1, dy: 0, side: "left" },
      { dx: 1, dy: 0, side: "right" },
    ] as const;

    ctx.strokeStyle = this._hexToRgba(color, 0.8);
    ctx.lineWidth = 2;

    for (const { dx, dy, side } of neighbors) {
      const neighborTerritory = this._getTerritoryAt(world, tx + dx, ty + dy);
      const isSame = neighborTerritory?.isSoleClaimed && neighborTerritory.soleOwnerId === nationId;

      if (!isSame) {
        ctx.beginPath();
        switch (side) {
          case "top":
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx + TILE_SIZE, sy);
            break;
          case "bottom":
            ctx.moveTo(sx, sy + TILE_SIZE);
            ctx.lineTo(sx + TILE_SIZE, sy + TILE_SIZE);
            break;
          case "left":
            ctx.moveTo(sx, sy);
            ctx.lineTo(sx, sy + TILE_SIZE);
            break;
          case "right":
            ctx.moveTo(sx + TILE_SIZE, sy);
            ctx.lineTo(sx + TILE_SIZE, sy + TILE_SIZE);
            break;
        }
        ctx.stroke();
      }
    }
  }

  private _getTerritoryAt(world: World, tx: number, ty: number): TerritoryComponent | undefined {
    const tiles = world.query(PositionComponent, TerritoryComponent);
    for (const entity of tiles) {
      const pos = entity.getComponent(PositionComponent);
      if (pos.col === tx && pos.row === ty) {
        return entity.getComponent(TerritoryComponent);
      }
    }
    return undefined;
  }

  // -------------------------------------------------------
  // 建築ハイライト
  // -------------------------------------------------------

  private _drawBuildHighlight(ctx: CanvasRenderingContext2D, cam: Camera): void {
    if (!this.buildHighlight) return;
    const { cx, cy, range, nationId } = this.buildHighlight;
    const color = NATION_COLORS[nationId] ?? "#ffffff";

    for (let dy = -range; dy <= range; dy++) {
      for (let dx = -range; dx <= range; dx++) {
        if (Math.sqrt(dx * dx + dy * dy) > range) continue;
        const { sx, sy } = cam.worldToScreen((cx + dx) * TILE_SIZE, (cy + dy) * TILE_SIZE);
        ctx.fillStyle = this._hexToRgba(color, BUILD_HIGHLIGHT_ALPHA);
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      }
    }
  }

  // -------------------------------------------------------
  // 建物描画
  // -------------------------------------------------------

  private _drawBuildings(
    world: World,
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    startCol: number,
    startRow: number,
    endCol: number,
    endRow: number
  ): void {
    const buildings = world.query(
      PositionComponent,
      BuildingComponent,
      RenderComponent,
      LevelComponent,
      OwnerComponent
    );

    for (const entity of buildings) {
      const pos = entity.getComponent(PositionComponent);
      const render = entity.getComponent(RenderComponent);
      const level = entity.getComponent(LevelComponent);
      const owner = entity.getComponent(OwnerComponent);

      if (pos.col < startCol || pos.col > endCol) continue;
      if (pos.row < startRow || pos.row > endRow) continue;

      const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);
      const color = NATION_COLORS[owner.nationId] ?? "#fff";

      // 背景円
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.beginPath();
      ctx.arc(sx + TILE_SIZE / 2, sy + TILE_SIZE / 2, TILE_SIZE * 0.38, 0, Math.PI * 2);
      ctx.fill();

      // アイコン
      ctx.font = `${TILE_SIZE * 0.45}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(render.iconText, sx + TILE_SIZE / 2, sy + TILE_SIZE / 2 - 2);

      // レベルバッジ
      ctx.fillStyle = color;
      ctx.font = `bold ${TILE_SIZE * 0.22}px monospace`;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";
      ctx.fillText(`Lv${level.level}`, sx + TILE_SIZE - 3, sy + TILE_SIZE - 2);

      // 拠点：城壁HPバー
      const wall = entity.tryGetComponent(WallComponent);
      if (wall) {
        this._drawHpBar(ctx, sx + 2, sy + TILE_SIZE - 10, TILE_SIZE - 4, 6, wall.ratio, color);
      }
    }
  }

  // -------------------------------------------------------
  // 城描画
  // -------------------------------------------------------

  private _drawCastles(
    world: World,
    ctx: CanvasRenderingContext2D,
    cam: Camera,
    startCol: number,
    startRow: number,
    endCol: number,
    endRow: number
  ): void {
    const castles = world.query(PositionComponent, OwnerComponent, WallComponent, RenderComponent);

    for (const entity of castles) {
      // BuildingComponent を持つものは建物扱い（拠点）→ スキップ
      if (entity.hasComponent(BuildingComponent)) continue;

      const pos = entity.getComponent(PositionComponent);
      const owner = entity.getComponent(OwnerComponent);
      const wall = entity.getComponent(WallComponent);
      const render = entity.getComponent(RenderComponent);

      if (pos.col < startCol || pos.col > endCol) continue;
      if (pos.row < startRow || pos.row > endRow) continue;

      const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);
      const color = NATION_COLORS[owner.nationId] ?? "#ffffff";

      // 強調枠
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);

      // アイコン
      ctx.font = `${TILE_SIZE * 0.6}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(render.iconText || "🏯", sx + TILE_SIZE / 2, sy + TILE_SIZE / 2 - 4);

      // 城壁HPバー
      this._drawHpBar(ctx, sx + 2, sy + TILE_SIZE - 10, TILE_SIZE - 4, 7, wall.ratio, color);
    }
  }

  // -------------------------------------------------------
  // HP バー
  // -------------------------------------------------------

  private _drawHpBar(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
    ratio: number,
    color: string
  ): void {
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width * Math.max(0, ratio), height);
    ctx.strokeStyle = "rgba(0,0,0,0.6)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
  }

  private _drawSoldierGroups(world: World, ctx: CanvasRenderingContext2D, cam: Camera): void {
    const groups = world.query(SoldierGroupComponent, MovementComponent, RenderComponent);

    for (const entity of groups) {
      const mv = entity.getComponent(MovementComponent);
      const sg = entity.getComponent(SoldierGroupComponent);
      const rc = entity.getComponent(RenderComponent);

      const screenX = mv.currentCol * TILE_SIZE - cam.x;
      const screenY = mv.currentRow * TILE_SIZE - cam.y;

      // 画面外スキップ
      if (
        screenX < -TILE_SIZE ||
        screenX > ctx.canvas.width + TILE_SIZE ||
        screenY < -TILE_SIZE ||
        screenY > ctx.canvas.height + TILE_SIZE
      )
        continue;

      const cx = screenX + TILE_SIZE / 2;
      const cy = screenY + TILE_SIZE / 2;

      // 背景円
      ctx.save();
      ctx.fillStyle = rc.color + "bb";
      ctx.beginPath();
      ctx.arc(cx, cy, TILE_SIZE * 0.38, 0, Math.PI * 2);
      ctx.fill();

      // アイコン
      ctx.font = `${TILE_SIZE * 0.45}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(rc.iconText, cx, cy - 2);

      // 兵士数
      ctx.fillStyle = "#ffffff";
      ctx.font = `bold ${TILE_SIZE * 0.22}px monospace`;
      ctx.textBaseline = "bottom";
      ctx.fillText(Math.ceil(sg.soldiers).toString(), cx, screenY + TILE_SIZE - 2);

      ctx.restore();
    }
  }
  // -------------------------------------------------------
  // HUD
  // -------------------------------------------------------

  private _drawHud(world: World, ctx: CanvasRenderingContext2D, cam: Camera): void {
    // 左上：デバッグ情報
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(8, 8, 300, 52);
    ctx.fillStyle = "#fff";
    ctx.font = "13px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`Camera: (${cam.x.toFixed(0)}, ${cam.y.toFixed(0)})`, 16, 14);
    ctx.fillText(`Entities: ${world.entityCount}  [Space] Pause`, 16, 34);

    // 右上：国別ステータス
    const nations = world.query(NationComponent, ResourceComponent);
    const panelW = 260;
    const panelH = 24 * nations.length + 12;
    const panelX = this._canvas.width - panelW - 8;
    const panelY = 8;

    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(panelX, panelY, panelW, panelH);

    nations.forEach((entity, i) => {
      const nation = entity.getComponent(NationComponent);
      const resource = entity.getComponent(ResourceComponent);
      const y = panelY + 10 + i * 24;

      ctx.fillStyle = nation.color;
      ctx.beginPath();
      ctx.arc(panelX + 12, y + 7, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = nation.alive ? "#fff" : "#555";
      ctx.font = "12px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(
        `${nation.name}  💰${resource.gold}  🌾${resource.food}  👥${resource.population}`,
        panelX + 24,
        y
      );
    });
  }

  // -------------------------------------------------------
  // 一時停止オーバーレイ
  // -------------------------------------------------------

  private _drawPauseOverlay(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 36px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("⏸  PAUSED", canvas.width / 2, canvas.height / 2);
    ctx.font = "16px sans-serif";
    ctx.fillStyle = "#aaa";
    ctx.fillText("Space キーで再開", canvas.width / 2, canvas.height / 2 + 44);
  }

  // -------------------------------------------------------
  // ユーティリティ
  // -------------------------------------------------------

  private _hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }
}

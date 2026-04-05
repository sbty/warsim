import { SCROLL_MARGIN, SCROLL_SPEED, MAP_COLS, MAP_ROWS, TILE_SIZE } from "../constants";

/**
 * カメラ（ビューポート）管理クラス。
 * ワールド座標 ⇔ スクリーン座標の変換と、
 * 画面端スクロールを担う。
 */
export class Camera {
  /** ワールド座標でのカメラ左上隅 */
  x = 0;
  y = 0;

  /** ビューポートサイズ（Canvasサイズと同じ） */
  viewWidth = 0;
  viewHeight = 0;

  // -------------------------------------------------------
  // 座標変換
  // -------------------------------------------------------

  /** ワールド座標 → スクリーン座標 */
  worldToScreen(wx: number, wy: number): { sx: number; sy: number } {
    return { sx: wx - this.x, sy: wy - this.y };
  }

  /** スクリーン座標 → ワールド座標 */
  screenToWorld(sx: number, sy: number): { wx: number; wy: number } {
    return { wx: sx + this.x, wy: sy + this.y };
  }

  /** スクリーン座標 → タイル座標 */
  screenToTile(sx: number, sy: number): { tx: number; ty: number } {
    const { wx, wy } = this.screenToWorld(sx, sy);
    return {
      tx: Math.floor(wx / TILE_SIZE),
      ty: Math.floor(wy / TILE_SIZE),
    };
  }

  // -------------------------------------------------------
  // スクロール更新（ScrollSystem から呼ばれる）
  // -------------------------------------------------------

  update(mouseX: number, mouseY: number, delta: number): void {
    const speed = SCROLL_SPEED * delta;

    if (mouseX < SCROLL_MARGIN) this.x -= speed;
    if (mouseX > this.viewWidth - SCROLL_MARGIN) this.x += speed;
    if (mouseY < SCROLL_MARGIN) this.y -= speed;
    if (mouseY > this.viewHeight - SCROLL_MARGIN) this.y += speed;

    this._clamp();
  }

  private _clamp(): void {
    const maxX = MAP_COLS * TILE_SIZE - this.viewWidth;
    const maxY = MAP_ROWS * TILE_SIZE - this.viewHeight;
    this.x = Math.max(0, Math.min(this.x, Math.max(0, maxX)));
    this.y = Math.max(0, Math.min(this.y, Math.max(0, maxY)));
  }
}

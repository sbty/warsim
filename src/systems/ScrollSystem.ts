import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { Camera } from "../utils/Camera";
import { SYSTEM_PRIORITY } from "../constants";

/**
 * マウスカーソルが画面端に来たときにカメラをスクロールする System。
 */
export class ScrollSystem extends System {
  readonly priority = SYSTEM_PRIORITY.SCROLL;

  private _mouseX = 0;
  private _mouseY = 0;
  private readonly _camera: Camera;

  constructor(camera: Camera, canvas: HTMLCanvasElement) {
    super();
    this._camera = camera;

    canvas.addEventListener("mousemove", (e) => {
      this._mouseX = e.clientX;
      this._mouseY = e.clientY;
    });
  }

  update(_world: World, delta: number): void {
    this._camera.update(this._mouseX, this._mouseY, delta);
  }
}

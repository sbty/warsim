import { World } from "./ecs/World";
import { Camera } from "./utils/Camera";
import { GameStateSystem } from "./systems/GameStateSystem";
import { MapGenerationSystem } from "./systems/MapGenerationSystem";
import { NationSetupSystem } from "./systems/NationSetupSystem";
import { TerritorySystem } from "./systems/TerritorySystem";
import { BuildSystem } from "./systems/BuildSystem";
import { ProductionSystem } from "./systems/ProductionSystem";
import { TransferSystem } from "./systems/TransferSystem";
import { FoodPenaltySystem } from "./systems/FoodPenaltySystem";
import { CultureSystem } from "./systems/CultureSystem";
import { RenderSystem } from "./systems/RenderSystem";
import { UISystem } from "./systems/UISystem";
import { ScrollSystem } from "./systems/ScrollSystem";
import { MovementSystem } from "./systems/MovementSystem"; // ✅ 追加
import { CombatSystem } from "./systems/CombatSystem"; // ✅ 追加
import { AISystem } from "./systems/AISystem";

export class Game {
  readonly canvas: HTMLCanvasElement;
  readonly ctx: CanvasRenderingContext2D;
  readonly world: World;
  readonly camera: Camera;

  readonly gameState: GameStateSystem;
  readonly renderSystem: RenderSystem;
  readonly buildSystem: BuildSystem;
  readonly uiSystem: UISystem;

  private _lastTime = 0;
  private _rafId = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Failed to get 2D context");
    this.ctx = ctx;

    this.camera = new Camera();
    this.world = new World();

    // ── System 登録（priority 昇順） ─────────────────────
    this.gameState = new GameStateSystem();
    this.world.addSystem(this.gameState); // 0

    this.world.addSystem(new ScrollSystem(this.camera, canvas)); // 10
    this.world.addSystem(new MapGenerationSystem()); // 20
    this.world.addSystem(new NationSetupSystem()); // 30
    this.world.addSystem(new TerritorySystem()); // 40

    this.buildSystem = new BuildSystem();
    this.world.addSystem(this.buildSystem); // 50
    this.world.addSystem(new AISystem(this.buildSystem)); // 55 ← 追加
    this.world.addSystem(new ProductionSystem()); // 60
    this.world.addSystem(new MovementSystem()); // ✅ 65
    this.world.addSystem(new TransferSystem()); // 70
    this.world.addSystem(new CombatSystem()); // ✅ 75
    this.world.addSystem(new FoodPenaltySystem()); // 80
    this.world.addSystem(new CultureSystem()); // 90

    this.renderSystem = new RenderSystem(this.ctx, this.camera, this.canvas);
    this.world.addSystem(this.renderSystem); // 100

    this.uiSystem = new UISystem(
      canvas,
      ctx,
      this.camera,
      this.buildSystem,
      this.renderSystem,
      this.gameState
    );
    this.world.addSystem(this.uiSystem); // 110
    // ──────────────────────────────────────────────────────

    this._resizeCanvas();
    window.addEventListener("resize", () => this._resizeCanvas());

    window.addEventListener("keydown", (e) => {
      if (e.code === "Space") {
        e.preventDefault();
        this.gameState.togglePause();
      }
    });
  }

  start(): void {
    this.gameState.startGame();
    this._lastTime = performance.now();
    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  stop(): void {
    cancelAnimationFrame(this._rafId);
  }

  private _loop(timestamp: number): void {
    const delta = Math.min((timestamp - this._lastTime) / 1000, 0.1);

    if (delta < 1 / 30) {
      this._rafId = requestAnimationFrame((t) => this._loop(t));
      return;
    }
    this._lastTime = timestamp;

    this.renderSystem.isPaused = this.gameState.isPaused;
    this.world.update(delta, this.gameState.isPaused);

    this._rafId = requestAnimationFrame((t) => this._loop(t));
  }

  private _resizeCanvas(): void {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.camera.viewWidth = window.innerWidth;
    this.camera.viewHeight = window.innerHeight;
  }
}

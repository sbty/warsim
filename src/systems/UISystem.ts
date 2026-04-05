import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { Entity } from "../ecs/Entity";
import { PositionComponent } from "../components/PositionComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { LevelComponent } from "../components/LevelComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { WallComponent } from "../components/WallComponent";
import { CultureComponent } from "../components/CultureComponent";
import { BuildSystem } from "./BuildSystem";
import { RenderSystem } from "./RenderSystem";
import { GameStateSystem } from "./GameStateSystem"; // ← import 追加
import { Camera } from "../utils/Camera";
import {
  BuildingType,
  BUILDING_NAMES,
  BUILDING_COST,
  LEVELUP_COST,
  PLAYER_NATION_ID,
  NATION_COLORS,
  TILE_SIZE,
  SYSTEM_PRIORITY,
} from "../constants";

// ── メニュー状態 ──────────────────────────────────────
type MenuState =
  | { type: "none" }
  | { type: "build"; tx: number; ty: number }
  | { type: "building"; entityId: number; tx: number; ty: number }; // ← tx/ty 追加

export class UISystem extends System {
  readonly priority = SYSTEM_PRIORITY.UI;

  private readonly _canvas: HTMLCanvasElement;
  private readonly _ctx: CanvasRenderingContext2D;
  private readonly _camera: Camera;
  private readonly _buildSystem: BuildSystem;
  private readonly _renderSystem: RenderSystem;
  private readonly _gameState: GameStateSystem; // ← 追加

  private _menu: MenuState = { type: "none" };

  // マウス座標（mousemove で常時更新）
  private _mouseX = 0;
  private _mouseY = 0;

  // クリックキュー：update() 内で消費する
  private _clickQueue: Array<{ x: number; y: number }> = [];

  // ターゲット選択モード
  private _targetSelectMode: {
    buildingEntityId: number;
    nationId: number;
  } | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    camera: Camera,
    buildSystem: BuildSystem,
    renderSystem: RenderSystem,
    gameState: GameStateSystem // ← 追加
  ) {
    super();
    this._canvas = canvas;
    this._ctx = ctx;
    this._camera = camera;
    this._buildSystem = buildSystem;
    this._renderSystem = renderSystem;
    this._gameState = gameState; // ← 追加

    // イベント登録はコンストラクタのみ（init との二重登録を防ぐ）
    canvas.addEventListener("mousemove", (e) => {
      const rect = canvas.getBoundingClientRect();
      this._mouseX = e.clientX - rect.left;
      this._mouseY = e.clientY - rect.top;
    });

    canvas.addEventListener("click", (e) => {
      const rect = canvas.getBoundingClientRect();
      this._clickQueue.push({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    });

    canvas.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      this._menu = { type: "none" };
      this._targetSelectMode = null;
    });
  }

  // -------------------------------------------------------
  // クリック処理
  // -------------------------------------------------------

  private _processClick(sx: number, sy: number, world: World): void {
    console.log("click sx,sy:", sx, sy);
    const tile = this._camera.screenToTile(sx, sy);
    console.log("tile tx,ty:", tile);

    const building1 = this._buildSystem._getBuildingAt(world, tile.tx, tile.ty);
    console.log("building:", building1?.id);

    // ターゲット選択モード
    if (this._targetSelectMode) {
      this._handleTargetSelect(sx, sy, world);
      this._lastClick = null; // ✅ 消費
      return;
    }

    // ── メニューが開いているときはここで return しない ──
    // ボタン判定は _drawBuildMenu / _drawBuildingMenu 内の
    // _consumeClickAt が担うので、ここでは何もしない
    if (this._menu.type === "build" || this._menu.type === "building") {
      // メニュー外クリックで閉じる判定のみ行う
      // ただし _lastClick は消費しない（_consumeClickAt に渡すため）
      return;
    }

    // メニューが閉じているとき：タイルクリック判定
    const { tx, ty } = this._camera.screenToTile(sx, sy);

    // 建物クリック
    const building = this._buildSystem._getBuildingAt(world, tx, ty);
    console.log("building:", building?.id, building?.getComponent(BuildingComponent)?.buildingType);
    if (building) {
      const owner = building.tryGetComponent(OwnerComponent);
      if (owner?.nationId === PLAYER_NATION_ID) {
        this._menu = { type: "building", entityId: building.id, tx: sx, ty: sy };
        this._lastClick = null; // ✅ 消費
        return;
      }
    }

    // 空きタイル → 建築メニュー
    this._menu = { type: "build", tx, ty };
    this._lastClick = null; // ✅ 消費
  }

  // -------------------------------------------------------
  // ターゲット選択
  // -------------------------------------------------------

  private _handleTargetSelect(sx: number, sy: number, world: World): void {
    if (!this._targetSelectMode) return;

    const { tx, ty } = this._camera.screenToTile(sx, sy);
    const { buildingEntityId, nationId } = this._targetSelectMode;

    // ✅ nationId フィルタなし → 全エンティティからタイルを検索
    const targetEntity = this._getBaseAt(world, tx, ty);

    if (targetEntity) {
      const targetOwner = targetEntity.getComponent(OwnerComponent);

      // ✅ 自国の建物はターゲットに設定しない（任意ルール。外してもOK）
      if (targetOwner && targetOwner.nationId === nationId) {
        console.warn("[UISystem] 自国の建物はターゲットに設定できません");
        this._targetSelectMode = null;
        return;
      }

      const success = this._buildSystem.changeTarget(
        world,
        buildingEntityId,
        nationId,
        targetEntity.id
      );

      if (success) {
        console.log(
          `[UISystem] ターゲット設定成功`,
          `buildingEntityId=${buildingEntityId}`,
          `→ targetEntityId=${targetEntity.id}`,
          `(${tx}, ${ty})`
        );
      } else {
        console.warn("[UISystem] changeTarget 失敗");
      }
    } else {
      console.log(`[UISystem] (${tx}, ${ty}) にベースが見つかりません`);
    }

    this._targetSelectMode = null;
  }
  // -------------------------------------------------------
  // 建物操作メニュー描画
  // -------------------------------------------------------

  private _drawBuildMenu(world: World, tx: number, ty: number): void {
    const ctx = this._ctx;
    const { sx, sy } = this._camera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);

    const panelW = 210;
    const itemH = 38;
    const items: BuildingType[] = [
      BuildingType.Farm,
      BuildingType.Shop,
      BuildingType.Barracks,
      BuildingType.House,
      BuildingType.Outpost,
    ];
    const panelH = items.length * itemH + 52;

    const menuX = Math.min(sx + TILE_SIZE + 4, this._canvas.width - panelW - 8);
    const menuY = Math.min(sy, this._canvas.height - panelH - 8);

    // パネル背景
    ctx.fillStyle = "rgba(15,15,25,0.94)";
    this._roundRect(ctx, menuX, menuY, panelW, panelH, 8);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    this._roundRect(ctx, menuX, menuY, panelW, panelH, 8);
    ctx.stroke();

    // タイトル
    ctx.fillStyle = "#ddd";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`建築  (${tx}, ${ty})`, menuX + 12, menuY + 12);

    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(menuX + 8, menuY + 32);
    ctx.lineTo(menuX + panelW - 8, menuY + 32);
    ctx.stroke();

    const resource = this._getPlayerResource(world);
    const gold = resource?.gold ?? 0;

    // ── ボタンクリック判定フラグ ──────────────────────
    let buttonClicked = false;

    items.forEach((type, i) => {
      const itemY = menuY + 38 + i * itemH;
      const cost = BUILDING_COST[type];
      const canAff = gold >= cost;
      const check = this._buildSystem.canBuild(world, PLAYER_NATION_ID, tx, ty, type);
      const enabled = check.ok;
      const hovered = this._isHover(menuX + 4, itemY + 2, panelW - 8, itemH - 4);

      // ホバー背景
      if (hovered) {
        ctx.fillStyle = enabled ? "rgba(255,255,255,0.14)" : "rgba(255,0,0,0.07)";
        this._roundRect(ctx, menuX + 4, itemY + 2, panelW - 8, itemH - 4, 4);
        ctx.fill();
      }

      // アイコン + 名前
      ctx.font = "16px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = enabled ? "#fff" : "#555";
      ctx.fillText(`${this._icon(type)} ${BUILDING_NAMES[type]}`, menuX + 12, itemY + itemH / 2);

      // コスト
      ctx.font = "12px monospace";
      ctx.textAlign = "right";
      ctx.fillStyle = canAff ? "#f0c040" : "#c04040";
      ctx.fillText(`💰${cost}`, menuX + panelW - 12, itemY + itemH / 2);

      // 不可理由
      if (!enabled) {
        ctx.font = "10px sans-serif";
        ctx.fillStyle = "#884444";
        ctx.textAlign = "left";
        ctx.fillText(check.reason.slice(0, 22), menuX + 12, itemY + itemH - 8);
      }

      // クリック判定
      if (enabled && this._consumeClickAt(menuX + 4, itemY + 2, panelW - 8, itemH - 4)) {
        buttonClicked = true;
        this._executeBuild(world, tx, ty, type);
      }
    });

    // 閉じるヒント
    ctx.fillStyle = "#555";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText("右クリックで閉じる", menuX + panelW / 2, menuY + panelH - 4);

    // ── メニュー外クリックで閉じる ──
    if (!buttonClicked) {
      const c = this._lastClick;
      if (c) {
        const inside =
          c.x >= menuX && c.x <= menuX + panelW && c.y >= menuY && c.y <= menuY + panelH;
        // ── ログ追加 ──
        console.log(
          `[UISystem] 閉じる判定 click=(${c.x},${c.y}) panel=(${menuX},${menuY},${panelW},${panelH}) inside=${inside}`
        );
        // ─────────────
        if (!inside) {
          this._lastClick = null;
          this._menu = { type: "none" };
        }
      }
    }
  }

  // -------------------------------------------------------
  // 建物操作の実行
  // -------------------------------------------------------

  private _drawBuildingMenu(world: World, entityId: number): void {
    if (this._menu.type !== "building") return;

    const entity = world.getEntity(entityId);
    if (entity == null) {
      this._menu = { type: "none" };
      return;
    }

    const building = entity.getComponent(BuildingComponent);
    console.log("buildingType:", building?.buildingType, "Outpost:", BuildingType.Outpost);
    const level = entity.getComponent(LevelComponent);
    const owner = entity.getComponent(OwnerComponent);
    const pos = entity.getComponent(PositionComponent);
    if (!building || !level || !owner || !pos) return;

    // 対象国のリソースを取得
    const nationEntity = world
      .query(NationComponent)
      .find((e) => e.getComponent(NationComponent)!.nationId === owner.nationId);
    const resource = nationEntity?.getComponent(ResourceComponent);
    const culture = nationEntity?.getComponent(CultureComponent);
    if (!resource || !culture) return;

    // ── パネル座標 ──
    const canvas = this._canvas;
    const panelW = 220;
    const panelH = 200;
    //  const menuX   = Math.min((this._menu as any).x ?? 0, canvas.width  - panelW - 8);
    //  const menuY   = Math.min((this._menu as any).y ?? 0, canvas.height - panelH - 8);
    console.log("menu pos", this._menu.tx, this._menu.ty);
    const menuX = Math.max(0, Math.min(this._menu.tx, canvas.width - panelW - 8));
    const menuY = Math.max(0, Math.min(this._menu.ty, canvas.height - panelH - 8));
    // ── パネル背景 ──
    const ctx = this._ctx;
    ctx.fillStyle = "rgba(20,20,30,0.92)";
    ctx.strokeStyle = "#aaa";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(menuX, menuY, panelW, panelH, 8);
    ctx.fill();
    ctx.stroke();

    // ── タイトル ──
    ctx.fillStyle = "#fff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(
      `${this.buildingLabel(building.buildingType)} Lv${level.level}`,
      menuX + 12,
      menuY + 22
    );

    // ── ボタン定義 ──
    const canLevelUp = level.level < Math.min(level.maxLevel, culture.maxBuildingLevel);
    const levelUpCost = 100 * level.level;

    const btnX = menuX + 12;
    const btnW = panelW - 24;
    const btnH = 36;

    const isOutpost = building.buildingType === BuildingType.Outpost;
    // ★ ここで buttons を宣言 ──────────────────────────────────────
    const buttons: {
      label: string;
      sub: string;
      enabled: boolean;
      y: number;
      action: string;
    }[] = isOutpost
      ? [
          {
            label: "攻撃対象を設定",
            sub: "クリックで敵拠点を指定",
            enabled: true,
            y: menuY + 40,
            action: "set_target",
          },
          {
            label: "解体",
            sub: "拠点を撤去",
            enabled: true,
            y: menuY + 84,
            action: "demolish",
          },
          {
            label: "閉じる",
            sub: "",
            enabled: true,
            y: menuY + 128,
            action: "close",
          },
        ]
      : [
          {
            label: "レベルアップ",
            sub: `💰${levelUpCost}`,
            enabled: canLevelUp && resource.gold >= levelUpCost,
            y: menuY + 40,
            action: "levelup",
          },
          {
            label: "解体",
            sub: "建物を撤去",
            enabled: true,
            y: menuY + 84,
            action: "demolish",
          },
          {
            label: "閉じる",
            sub: "",
            enabled: true,
            y: menuY + 128,
            action: "close",
          },
        ];
    // ──────────────────────────────────────────────────────────────

    let buttonClicked = false;

    buttons.forEach(({ label, sub, enabled, y, action }) => {
      // ボタン背景
      ctx.fillStyle = enabled ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)";
      ctx.beginPath();
      ctx.roundRect(btnX, y, btnW, btnH, 6);
      ctx.fill();

      // ラベル
      ctx.fillStyle = enabled ? "#fff" : "#666";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(label, btnX + 10, y + 16);

      // サブテキスト
      if (sub) {
        ctx.fillStyle = enabled ? "#aaa" : "#555";
        ctx.font = "11px sans-serif";
        ctx.fillText(sub, btnX + 10, y + 30);
      }

      if (enabled && this._consumeClickAt(btnX, y, btnW, btnH)) {
        buttonClicked = true;
        this._handleBuildingAction(world, entityId, action);
      }
    });

    // ── メニュー外クリックで閉じる ──
    if (!buttonClicked) {
      const c = this._lastClick;
      if (c) {
        const inside =
          c.x >= menuX && c.x <= menuX + panelW && c.y >= menuY && c.y <= menuY + panelH;
        if (!inside) {
          this._lastClick = null;
          this._menu = { type: "none" };
        }
      }
    }
  }

  private _handleBuildingAction(world: World, entityId: number, action: string): void {
    switch (action) {
      case "levelup": {
        const entity = world.getEntity(entityId);
        if (!entity) break;
        const level = entity.getComponent(LevelComponent);
        const owner = entity.getComponent(OwnerComponent);
        if (!level || !owner) break;

        const cost = 100 * level.level;
        const nationEntity = world
          .query(NationComponent)
          .find((e) => e.getComponent(NationComponent)!.nationId === owner.nationId);
        const resource = nationEntity?.getComponent(ResourceComponent);
        if (!resource || resource.gold < cost) break;

        resource.gold -= cost;
        level.level += 1;
        break;
      }

      case "demolish": {
        world.destroyEntity(entityId);
        break;
      }

      case "set_target": {
        const entity = world.getEntity(entityId);
        if (!entity) break;
        const owner = entity.getComponent(OwnerComponent);
        if (!owner) break;

        // ターゲット選択モードに入る
        this._targetSelectMode = {
          buildingEntityId: entityId,
          nationId: owner.nationId,
        };
        break;
      }

      case "close":
      default:
        break;
    }

    // アクション実行後はメニューを閉じる
    this._menu = { type: "none" };
    this._lastClick = null;
  }
  // -------------------------------------------------------
  // 建築実行
  // -------------------------------------------------------

  private _executeBuild(world: World, tx: number, ty: number, type: BuildingType): void {
    console.log(`[UISystem] _executeBuild tx=${tx} ty=${ty} type=${type}`);

    const castle = this._getPlayerCastle(world);
    console.log(`[UISystem] castle=${castle?.id ?? "none"}`);

    if (!castle) {
      console.warn("[UISystem] プレイヤーの城が見つかりません");
      return;
    }

    const result = this._buildSystem.build(world, PLAYER_NATION_ID, tx, ty, type, castle.id);
    console.log(`[UISystem] build result=${result?.id ?? "null"}`);

    this._menu = { type: "none" };
  }

  // -------------------------------------------------------
  // ターゲット選択ヒント
  // -------------------------------------------------------

  private _drawTargetSelectHint(): void {
    const ctx = this._ctx;
    const w = 320;
    const h = 36;
    const x = (this._canvas.width - w) / 2;
    const y = this._canvas.height - h - 20;

    ctx.fillStyle = "rgba(15,15,25,0.9)";
    this._roundRect(ctx, x, y, w, h, 6);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 1;
    this._roundRect(ctx, x, y, w, h, 6);
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🎯 ターゲットにする城 / 拠点をクリック", x + w / 2, y + h / 2);
  }

  // -------------------------------------------------------
  // メニュー境界チェック（メニュー外クリックで閉じるため）
  // -------------------------------------------------------

  private _isInsideBuildMenuPanel(
    world: World,
    tx: number,
    ty: number,
    sx: number,
    sy: number
  ): boolean {
    const { sx: ox, sy: oy } = this._camera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);
    const panelW = 210;
    const panelH = 5 * 38 + 52;
    const menuX = Math.min(ox + TILE_SIZE + 4, this._canvas.width - panelW - 8);
    const menuY = Math.min(oy, this._canvas.height - panelH - 8);
    return sx >= menuX && sx <= menuX + panelW && sy >= menuY && sy <= menuY + panelH;
  }

  private _isInsideBuildingMenuPanel(tx: number, ty: number, sx: number, sy: number): boolean {
    const { sx: ox, sy: oy } = this._camera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);
    const panelW = 220;
    const panelH = 170;
    const menuX = Math.min(ox + TILE_SIZE + 4, this._canvas.width - panelW - 8);
    const menuY = Math.min(oy, this._canvas.height - panelH - 8);
    return sx >= menuX && sx <= menuX + panelW && sy >= menuY && sy <= menuY + panelH;
  }

  // -------------------------------------------------------
  // クリック消費（ボタンヒットテスト）
  // -------------------------------------------------------

  /**
   * キューに残っているクリックが指定矩形内にあれば消費して true を返す。
   * update() 内の描画ループで使う。
   */
  private _consumeClickAt(bx: number, by: number, bw: number, bh: number): boolean {
    const c = this._lastClick;
    if (!c) return false;
    const hit = c.x >= bx && c.x <= bx + bw && c.y >= by && c.y <= by + bh;
    if (hit) {
      this._lastClick = null;
      return true;
    }
    return false;
  }

  /** 今フレームで処理したクリック座標（ボタン判定に使う） */
  private _lastClick: { x: number; y: number } | null = null;

  // -------------------------------------------------------
  // update の冒頭で呼ぶクリックキュー処理を修正
  // -------------------------------------------------------

  // ※ update() を以下に完全置き換え
  // （_lastClick の管理を追加）

  override update(world: World, _delta: number): void {
    // クリックキューから最初の1件を今フレームのクリックとして処理
    const click = this._clickQueue.shift() ?? null;
    this._lastClick = click;

    if (click) {
      this._processClick(click.x, click.y, world);
    }

    // 残りのキューは捨てる（1フレームに1クリックのみ処理）
    this._clickQueue = [];

    // メニュー描画
    switch (this._menu.type) {
      case "build":
        this._drawBuildMenu(world, this._menu.tx, this._menu.ty);
        break;
      case "building":
        this._drawBuildingMenu(world, this._menu.entityId);
        break;
    }

    if (this._targetSelectMode) {
      this._drawTargetSelectHint();
    }
    this._drawGameResult();
  }

  // -------------------------------------------------------
  // ホバー判定
  // -------------------------------------------------------

  private _isHover(bx: number, by: number, bw: number, bh: number): boolean {
    return (
      this._mouseX >= bx && this._mouseX <= bx + bw && this._mouseY >= by && this._mouseY <= by + bh
    );
  }

  // -------------------------------------------------------
  // ユーティリティ
  // -------------------------------------------------------

  private _getPlayerCastle(world: World): Entity | undefined {
    const castles = world.query(PositionComponent, OwnerComponent, WallComponent);
    for (const e of castles) {
      const o = e.getComponent(OwnerComponent);
      if (o.nationId === PLAYER_NATION_ID && !e.hasComponent(BuildingComponent)) {
        return e;
      }
    }
    return undefined;
  }

  private _getBaseAt(
    world: World,
    tx: number,
    ty: number,
    nationId?: number // ← optional に変更
  ): Entity | undefined {
    const bases = world.query(PositionComponent, OwnerComponent);
    for (const e of bases) {
      const pos = e.getComponent(PositionComponent);
      if (pos.col !== tx || pos.row !== ty) continue;

      // nationId が指定されている場合のみ国籍フィルタを適用
      if (nationId !== undefined) {
        const own = e.getComponent(OwnerComponent);
        if (own.nationId !== nationId) continue;
      }

      // 城（BuildingComponent なし）または拠点（Outpost）のみ対象
      const isBase =
        !e.hasComponent(BuildingComponent) ||
        e.getComponent(BuildingComponent).buildingType === BuildingType.Outpost;

      if (isBase) return e;
    }
    return undefined;
  }

  private _getPlayerResource(world: World): ResourceComponent | undefined {
    const nations = world.query(NationComponent, ResourceComponent);
    for (const e of nations) {
      if (e.getComponent(NationComponent).nationId === PLAYER_NATION_ID) {
        return e.getComponent(ResourceComponent);
      }
    }
    return undefined;
  }

  private _icon(type: BuildingType): string {
    const m: Record<BuildingType, string> = {
      [BuildingType.Farm]: "🌾",
      [BuildingType.Shop]: "🏪",
      [BuildingType.Barracks]: "⚔️",
      [BuildingType.House]: "🏠",
      [BuildingType.Outpost]: "🗼",
    };
    return m[type] ?? "?";
  }

  private _roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  private _drawGameResult(): void {
  const state = this._gameState.state;
  if (state !== "win" && state !== "lose") return;

  const ctx = this._ctx;
  const w = this._canvas.width;
  const h = this._canvas.height;

  // 半透明オーバーレイ
  ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
  ctx.fillRect(0, 0, w, h);

  // メインテキスト
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 72px sans-serif";
  ctx.fillStyle = state === "win" ? "#ffd700" : "#ff4444";
  ctx.fillText(state === "win" ? "🎉 勝利！" : "💀 敗北", w / 2, h / 2);

  // サブテキスト
  ctx.font = "24px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("リロードで再スタート", w / 2, h / 2 + 80);
}

private buildingLabel(type: BuildingType): string {
  switch (type) {
    case BuildingType.Farm:
      return "畑";
    case BuildingType.Shop:
      return "商店";
    case BuildingType.Barracks:
      return "兵舎";
    case BuildingType.House:
      return "住居";
    case BuildingType.Outpost:
      return "拠点";
    default:
      return "建物";
  }
}

}
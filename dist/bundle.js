"use strict";
(() => {
  // src/ecs/Entity.ts
  var _nextId = 0;
  var Entity = class {
    constructor() {
      this._components = /* @__PURE__ */ new Map();
      this.id = _nextId++;
    }
    // -------------------------------------------------------
    // Component の追加 / 取得 / 削除 / 有無
    // -------------------------------------------------------
    addComponent(component) {
      const key = component.constructor.name;
      this._components.set(key, component);
      return this;
    }
    getComponent(ctor) {
      const comp = this._components.get(ctor.name);
      if (comp === void 0) {
        throw new Error(`Entity(${this.id}) does not have component: ${ctor.name}`);
      }
      return comp;
    }
    tryGetComponent(ctor) {
      return this._components.get(ctor.name);
    }
    hasComponent(ctor) {
      return this._components.has(ctor.name);
    }
    removeComponent(ctor) {
      this._components.delete(ctor.name);
      return this;
    }
  };

  // src/ecs/World.ts
  var World = class {
    constructor() {
      this._entities = /* @__PURE__ */ new Map();
      this._systems = [];
    }
    // -------------------------------------------------------
    // Entity 管理
    // -------------------------------------------------------
    createEntity() {
      const entity = new Entity();
      this._entities.set(entity.id, entity);
      return entity;
    }
    destroyEntity(entityOrId) {
      const id = typeof entityOrId === "number" ? entityOrId : entityOrId.id;
      this._entities.delete(id);
    }
    getEntity(id) {
      return this._entities.get(id);
    }
    query(...ctors) {
      const result = [];
      for (const entity of this._entities.values()) {
        if (ctors.every((c) => entity.hasComponent(c))) {
          result.push(entity);
        }
      }
      return result;
    }
    get entities() {
      return this._entities.values();
    }
    get entityCount() {
      return this._entities.size;
    }
    // -------------------------------------------------------
    // System 管理
    // -------------------------------------------------------
    addSystem(system) {
      this._systems.push(system);
      this._systems.sort((a, b) => a.priority - b.priority);
      system.init(this);
      return this;
    }
    /**
     * 全 System の update を呼び出す。
     * @param delta 前フレームからの経過秒数
     * @param paused 一時停止中かどうか（GameStateSystem だけが true でも動く）
     */
    update(delta, paused = false) {
      for (const system of this._systems) {
        if (paused && system.priority > 0)
          continue;
        system.update(this, delta);
      }
    }
  };

  // src/constants.ts
  var TILE_SIZE = 48;
  var MAP_COLS = 60;
  var MAP_ROWS = 40;
  var SCROLL_MARGIN = 60;
  var SCROLL_SPEED = 400;
  var BUILDABLE_TILE_TYPES = /* @__PURE__ */ new Set(["plain" /* Plain */, "grass" /* Grass */]);
  var TILE_COLORS = {
    ["plain" /* Plain */]: "#d4c98a",
    ["grass" /* Grass */]: "#7ec87e",
    ["forest" /* Forest */]: "#2d6a2d",
    ["mountain" /* Mountain */]: "#8c7b6e",
    ["river" /* River */]: "#5a9fd4",
    ["sea" /* Sea */]: "#2a6496"
  };
  var NATION_COUNT = 5;
  var PLAYER_NATION_ID = 0;
  var NATION_COLORS = {
    0: "#4a90d9",
    // プレイヤー：青
    1: "#d94a4a",
    // AI1：赤
    2: "#d9c44a",
    // AI2：黄
    3: "#4ad94a",
    // AI3：緑
    4: "#9b4ad9"
    // AI4：紫
  };
  var NATION_NAMES = {
    0: "\u30D7\u30EC\u30A4\u30E4\u30FC",
    1: "\u8D64\u56FD",
    2: "\u9EC4\u56FD",
    3: "\u7DD1\u56FD",
    4: "\u7D2B\u56FD"
  };
  var CASTLE_MIN_DISTANCE = 12;
  var INITIAL_GOLD = 500;
  var INITIAL_FOOD = 200;
  var INITIAL_POPULATION = 100;
  var INITIAL_SOLDIERS = 30;
  var INITIAL_WALL_HP = 200;
  var CASTLE_BUILD_RANGE = 8;
  var OUTPOST_BUILD_RANGE = 4;
  var TERRITORY_ALPHA = 0.25;
  var BUILD_HIGHLIGHT_ALPHA = 0.45;
  var BUILDING_ICONS = {
    ["farm" /* Farm */]: "\u{1F33E}",
    ["shop" /* Shop */]: "\u{1F3EA}",
    ["barracks" /* Barracks */]: "\u2694\uFE0F",
    ["house" /* House */]: "\u{1F3E0}",
    ["outpost" /* Outpost */]: "\u{1F5FC}"
  };
  var BUILDING_NAMES = {
    ["farm" /* Farm */]: "\u7551",
    ["shop" /* Shop */]: "\u5546\u5E97",
    ["barracks" /* Barracks */]: "\u5175\u820E",
    ["house" /* House */]: "\u4F4F\u5C45",
    ["outpost" /* Outpost */]: "\u62E0\u70B9"
  };
  var BUILDING_COST = {
    ["farm" /* Farm */]: 50,
    ["shop" /* Shop */]: 80,
    ["barracks" /* Barracks */]: 100,
    ["house" /* House */]: 60,
    ["outpost" /* Outpost */]: 150
  };
  var LEVELUP_COST = {
    1: 80,
    2: 150,
    3: 250,
    4: 400
  };
  var OUTPOST_REACH_MIN = 8;
  var OUTPOST_REACH_MAX = 9;
  var OUTPOST_EXCLUSION = 7;
  var FOOD_CONSUMPTION_PER_SOLDIER = 0.02;
  var FOOD_CONSUMPTION_PER_POPULATION = 5e-3;
  var FOOD_PENALTY_SOLDIER_INTERVAL = 5;
  var FOOD_PENALTY_SOLDIER_AMOUNT = 2;
  var FOOD_PENALTY_POPULATION_INTERVAL = 10;
  var FOOD_PENALTY_POPULATION_AMOUNT = 5;
  var POPULATION_TO_OFFICIALS = [
    { population: 0, generals: 1, officials: 1 },
    { population: 100, generals: 1, officials: 1 },
    { population: 300, generals: 2, officials: 2 },
    { population: 600, generals: 3, officials: 3 },
    { population: 1e3, generals: 4, officials: 4 }
  ];
  var CULTURE_TO_MAX_BUILDING_LEVEL = [
    { cultureLevel: 2, maxBuildingLevel: 2 },
    { cultureLevel: 4, maxBuildingLevel: 3 },
    { cultureLevel: 6, maxBuildingLevel: 4 },
    { cultureLevel: 8, maxBuildingLevel: 5 }
  ];
  var SOLDIER_MOVE_SPEED = 2;
  var SOLDIER_ATTRITION_RATE = 0.5;
  var TRANSFER_INTERVAL = 5;
  var TRANSFER_RATIO = 0.5;
  var TRANSFER_MIN_SOLDIERS = 10;
  var COMBAT_WALL_DPS = 5;
  var COMBAT_SOLDIER_DPS = 1;
  var ARRIVAL_THRESHOLD = 0.5;
  var SYSTEM_PRIORITY = {
    GAME_STATE: 0,
    SCROLL: 10,
    MAP_GENERATION: 20,
    NATION_SETUP: 30,
    TERRITORY: 40,
    BUILD: 50,
    // ★追加
    AI: 55,
    // ← 追加
    PRODUCTION: 60,
    // ★追加
    MOVEMENT: 65,
    TRANSFER: 70,
    // ★追加
    COMBAT: 75,
    FOOD_PENALTY: 80,
    // ★追加
    CULTURE: 90,
    // ★追加
    RENDER: 100,
    UI: 110
    // ★追加
  };

  // src/utils/Camera.ts
  var Camera = class {
    constructor() {
      /** ワールド座標でのカメラ左上隅 */
      this.x = 0;
      this.y = 0;
      /** ビューポートサイズ（Canvasサイズと同じ） */
      this.viewWidth = 0;
      this.viewHeight = 0;
    }
    // -------------------------------------------------------
    // 座標変換
    // -------------------------------------------------------
    /** ワールド座標 → スクリーン座標 */
    worldToScreen(wx, wy) {
      return { sx: wx - this.x, sy: wy - this.y };
    }
    /** スクリーン座標 → ワールド座標 */
    screenToWorld(sx, sy) {
      return { wx: sx + this.x, wy: sy + this.y };
    }
    /** スクリーン座標 → タイル座標 */
    screenToTile(sx, sy) {
      const { wx, wy } = this.screenToWorld(sx, sy);
      return {
        tx: Math.floor(wx / TILE_SIZE),
        ty: Math.floor(wy / TILE_SIZE)
      };
    }
    // -------------------------------------------------------
    // スクロール更新（ScrollSystem から呼ばれる）
    // -------------------------------------------------------
    update(mouseX, mouseY, delta) {
      const speed = SCROLL_SPEED * delta;
      if (mouseX < SCROLL_MARGIN)
        this.x -= speed;
      if (mouseX > this.viewWidth - SCROLL_MARGIN)
        this.x += speed;
      if (mouseY < SCROLL_MARGIN)
        this.y -= speed;
      if (mouseY > this.viewHeight - SCROLL_MARGIN)
        this.y += speed;
      this._clamp();
    }
    _clamp() {
      const maxX = MAP_COLS * TILE_SIZE - this.viewWidth;
      const maxY = MAP_ROWS * TILE_SIZE - this.viewHeight;
      this.x = Math.max(0, Math.min(this.x, Math.max(0, maxX)));
      this.y = Math.max(0, Math.min(this.y, Math.max(0, maxY)));
    }
  };

  // src/ecs/System.ts
  var System = class {
    /** System 初期化（World への登録時に一度だけ呼ばれる） */
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    init(_world) {
    }
  };

  // src/ecs/Component.ts
  var Component = class {
  };

  // src/components/NationComponent.ts
  var NationComponent = class extends Component {
    constructor(nationId, name, color, isPlayer, alive = true) {
      super();
      this.nationId = nationId;
      this.name = name;
      this.color = color;
      this.isPlayer = isPlayer;
      this.alive = alive;
    }
  };

  // src/systems/GameStateSystem.ts
  var GameStateSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = 0;
      this._state = "title";
    }
    get state() {
      return this._state;
    }
    get isPaused() {
      return this._state === "paused";
    }
    startGame() {
      this._state = "playing";
    }
    pause() {
      if (this._state === "playing")
        this._state = "paused";
    }
    resume() {
      if (this._state === "paused")
        this._state = "playing";
    }
    togglePause() {
      if (this._state === "playing")
        this.pause();
      else if (this._state === "paused")
        this.resume();
    }
    setWin() {
      this._state = "win";
    }
    setLose() {
      this._state = "lose";
    }
    update(world, _delta) {
      if (this._state === "win" || this._state === "lose")
        return;
      if (this._state !== "playing")
        return;
      const nations = world.query(NationComponent);
      let playerAlive = false;
      let enemyAliveCount = 0;
      for (const n of nations) {
        const nc = n.getComponent(NationComponent);
        if (!nc.alive)
          continue;
        if (nc.nationId === PLAYER_NATION_ID) {
          playerAlive = true;
        } else {
          enemyAliveCount++;
        }
      }
      if (!playerAlive) {
        this._state = "lose";
        console.log("[GameState] LOSE");
        return;
      }
      if (enemyAliveCount === 0) {
        this._state = "win";
        console.log("[GameState] WIN");
      }
    }
  };

  // src/components/PositionComponent.ts
  var PositionComponent = class extends Component {
    constructor(col, row) {
      super();
      this.col = col;
      this.row = row;
    }
  };

  // src/components/TileTypeComponent.ts
  var TileTypeComponent = class extends Component {
    constructor(tileType) {
      super();
      this.tileType = tileType;
    }
  };

  // src/components/RenderComponent.ts
  var RenderComponent = class extends Component {
    /**
     * @param color      塗りつぶし色（CSS カラー文字列）
     * @param iconText   アイコン代わりのテキスト（絵文字・記号など。空文字でなし）
     * @param visible    描画するかどうか
     */
    constructor(color, iconText = "", visible = true) {
      super();
      this.color = color;
      this.iconText = iconText;
      this.visible = visible;
    }
  };

  // src/utils/noise.ts
  var ValueNoise2D = class {
    constructor(seed, size = 256) {
      this._size = size;
      this._perm = new Float32Array(size);
      let s = seed | 0;
      for (let i = 0; i < size; i++) {
        s = Math.imul(s, 1664525) + 1013904223 | 0;
        this._perm[i] = (s >>> 0) / 4294967295;
      }
    }
    /** 座標 (x, y) でのノイズ値（0〜1）を返す */
    sample(x, y) {
      const size = this._size;
      const xi = Math.floor(x) & size - 1;
      const yi = Math.floor(y) & size - 1;
      const xf = x - Math.floor(x);
      const yf = y - Math.floor(y);
      const v00 = this._perm[xi + yi * 57 & size - 1] ?? 0;
      const v10 = this._perm[xi + 1 + yi * 57 & size - 1] ?? 0;
      const v01 = this._perm[xi + (yi + 1) * 57 & size - 1] ?? 0;
      const v11 = this._perm[xi + 1 + (yi + 1) * 57 & size - 1] ?? 0;
      const ux = xf * xf * (3 - 2 * xf);
      const uy = yf * yf * (3 - 2 * yf);
      return v00 * (1 - ux) * (1 - uy) + v10 * ux * (1 - uy) + v01 * (1 - ux) * uy + v11 * ux * uy;
    }
    /** オクターブ合成（より自然な地形向け） */
    octave(x, y, octaves, persistence) {
      let value = 0;
      let amplitude = 1;
      let frequency = 1;
      let max = 0;
      for (let i = 0; i < octaves; i++) {
        value += this.sample(x * frequency, y * frequency) * amplitude;
        max += amplitude;
        amplitude *= persistence;
        frequency *= 2;
      }
      return value / max;
    }
  };

  // src/systems/MapGenerationSystem.ts
  var MapGenerationSystem = class extends System {
    constructor(seed) {
      super();
      this.priority = SYSTEM_PRIORITY.MAP_GENERATION;
      /** タイル座標 → Entity ID のルックアップ用 */
      this.tileIndex = /* @__PURE__ */ new Map();
      this._seed = seed ?? Math.random() * 4294967295 | 0;
    }
    init(world) {
      this._generate(world);
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    update(_world, _delta) {
    }
    // -------------------------------------------------------
    // 内部：マップ生成
    // -------------------------------------------------------
    _generate(world) {
      const elevNoise = new ValueNoise2D(this._seed, 256);
      const moistNoise = new ValueNoise2D(this._seed ^ 3735928559, 256);
      const scale = 0.08;
      for (let y = 0; y < MAP_ROWS; y++) {
        for (let x = 0; x < MAP_COLS; x++) {
          const elev = elevNoise.octave(x * scale, y * scale, 4, 0.5);
          const moist = moistNoise.octave(x * scale, y * scale, 2, 0.5);
          const tileType = this._classify(elev, moist);
          const color = TILE_COLORS[tileType];
          const entity = world.createEntity();
          entity.addComponent(new PositionComponent(x, y)).addComponent(new TileTypeComponent(tileType)).addComponent(new RenderComponent(color));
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
    _classify(elev, moist) {
      if (elev < 0.3)
        return "sea" /* Sea */;
      if (elev < 0.38)
        return "river" /* River */;
      if (elev < 0.55)
        return "plain" /* Plain */;
      if (elev < 0.72)
        return "grass" /* Grass */;
      if (elev < 0.85)
        return moist > 0.5 ? "forest" /* Forest */ : "grass" /* Grass */;
      return "mountain" /* Mountain */;
    }
  };

  // src/components/OwnerComponent.ts
  var OwnerComponent = class extends Component {
    constructor(nationId) {
      super();
      this.nationId = nationId;
    }
  };

  // src/components/ResourceComponent.ts
  var ResourceComponent = class extends Component {
    constructor(gold, food, population, soldiers) {
      super();
      this.gold = gold;
      this.food = food;
      this.population = population;
      this.soldiers = soldiers;
    }
  };

  // src/components/CultureComponent.ts
  var CultureComponent = class extends Component {
    constructor(generals = 1, officials = 1, cultureLevel = 2, maxBuildingLevel = 2) {
      super();
      this.generals = generals;
      this.officials = officials;
      this.cultureLevel = cultureLevel;
      this.maxBuildingLevel = maxBuildingLevel;
    }
  };

  // src/components/WallComponent.ts
  var WallComponent = class extends Component {
    constructor(hp, maxHp) {
      super();
      this.hp = hp;
      this.maxHp = maxHp;
    }
    get ratio() {
      return this.maxHp > 0 ? this.hp / this.maxHp : 0;
    }
  };

  // src/components/RangeComponent.ts
  var RangeComponent = class extends Component {
    constructor(range) {
      super();
      this.range = range;
    }
  };

  // src/systems/NationSetupSystem.ts
  var NationSetupSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.NATION_SETUP;
      /**
       * nationId → CastleEntity の PositionComponent を引ける Map。
       * 他 System（TerritorySystem など）から参照する。
       */
      this.castlePositions = /* @__PURE__ */ new Map();
      /**
       * nationId → NationEntity ID
       */
      this.nationEntityIds = /* @__PURE__ */ new Map();
    }
    init(world) {
      const positions = this._pickCastlePositions(world);
      this._createNations(world, positions);
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    update(_world, _delta) {
    }
    // -------------------------------------------------------
    // 城の配置座標を決定
    // -------------------------------------------------------
    _pickCastlePositions(world) {
      const candidates = [];
      for (const entity of world.entities) {
        const tileType = entity.tryGetComponent(TileTypeComponent);
        const pos = entity.tryGetComponent(PositionComponent);
        if (!tileType || !pos)
          continue;
        if (BUILDABLE_TILE_TYPES.has(tileType.tileType)) {
          candidates.push({ col: pos.col, row: pos.row });
        }
      }
      if (candidates.length < NATION_COUNT) {
        throw new Error("\u5EFA\u7BC9\u53EF\u80FD\u30BF\u30A4\u30EB\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u307E\u3059\u3002\u30DE\u30C3\u30D7\u3092\u518D\u751F\u6210\u3057\u3066\u304F\u3060\u3055\u3044\u3002");
      }
      this._shuffle(candidates);
      const chosen = [];
      for (const candidate of candidates) {
        if (chosen.length >= NATION_COUNT)
          break;
        const tooClose = chosen.some((c) => this._distance(c, candidate) < CASTLE_MIN_DISTANCE);
        if (!tooClose)
          chosen.push(candidate);
      }
      if (chosen.length < NATION_COUNT) {
        console.warn("[NationSetupSystem] CASTLE_MIN_DISTANCE \u304C\u53B3\u3057\u3059\u304E\u308B\u305F\u3081\u30D5\u30A9\u30FC\u30EB\u30D0\u30C3\u30AF");
        chosen.length = 0;
        for (const candidate of candidates) {
          if (chosen.length >= NATION_COUNT)
            break;
          const tooClose = chosen.some((c) => this._distance(c, candidate) < CASTLE_MIN_DISTANCE / 2);
          if (!tooClose)
            chosen.push(candidate);
        }
      }
      if (chosen.length < NATION_COUNT) {
        throw new Error("\u57CE\u306E\u914D\u7F6E\u5EA7\u6A19\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u307E\u3059\u3002");
      }
      return chosen;
    }
    // -------------------------------------------------------
    // NationEntity + CastleEntity の生成
    // -------------------------------------------------------
    _createNations(world, positions) {
      for (let nationId = 0; nationId < NATION_COUNT; nationId++) {
        const pos = positions[nationId];
        if (!pos)
          continue;
        const color = NATION_COLORS[nationId] ?? "#ffffff";
        const name = NATION_NAMES[nationId] ?? `\u56FD${nationId}`;
        const isPlayer = nationId === PLAYER_NATION_ID;
        const nationEntity = world.createEntity();
        nationEntity.addComponent(new NationComponent(nationId, name, color, isPlayer)).addComponent(
          new ResourceComponent(INITIAL_GOLD, INITIAL_FOOD, INITIAL_POPULATION, INITIAL_SOLDIERS)
        ).addComponent(new CultureComponent());
        this.nationEntityIds.set(nationId, nationEntity.id);
        const castleEntity = world.createEntity();
        castleEntity.addComponent(new PositionComponent(pos.col, pos.row)).addComponent(new OwnerComponent(nationId)).addComponent(new WallComponent(INITIAL_WALL_HP, INITIAL_WALL_HP)).addComponent(new RangeComponent(CASTLE_BUILD_RANGE)).addComponent(new RenderComponent(color, "\u{1F3EF}"));
        this.castlePositions.set(nationId, { col: pos.col, row: pos.row });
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
    _markCastleTile(world, tx, ty, color) {
      for (const entity of world.entities) {
        const pos = entity.tryGetComponent(PositionComponent);
        if (!pos || pos.col !== tx || pos.row !== ty)
          continue;
        if (!entity.hasComponent(TileTypeComponent))
          continue;
        const render = entity.tryGetComponent(RenderComponent);
        if (render)
          render.color = color;
        break;
      }
    }
    // -------------------------------------------------------
    // ユーティリティ
    // -------------------------------------------------------
    _distance(a, b) {
      return Math.sqrt((a.col - b.col) ** 2 + (a.row - b.row) ** 2);
    }
    _shuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = arr[i];
        arr[i] = arr[j];
        arr[j] = tmp;
      }
    }
  };

  // src/components/TerritoryComponent.ts
  var TerritoryComponent = class extends Component {
    constructor(ownerIds = []) {
      super();
      this.ownerIds = ownerIds;
    }
    /** 単独支配しているか */
    get isSoleClaimed() {
      return this.ownerIds.length === 1;
    }
    /** 支配国 ID（単独支配のときのみ意味を持つ） */
    get soleOwnerId() {
      return this.ownerIds[0] ?? -1;
    }
    /** 重複支配（ニュートラル）か */
    get isContested() {
      return this.ownerIds.length >= 2;
    }
    /** リセット */
    clear() {
      this.ownerIds = [];
    }
    addOwner(nationId) {
      if (!this.ownerIds.includes(nationId)) {
        this.ownerIds.push(nationId);
      }
    }
  };

  // src/systems/TerritorySystem.ts
  var TerritorySystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.TERRITORY;
      /**
       * 更新頻度の最適化：毎フレーム全タイルを走査するのは重いため、
       * 一定間隔（0.5秒）ごとに再計算する。
       */
      this._timer = 0;
      this._interval = 0.5;
      // 秒
      // タイル座標 → TileEntity の高速ルックアップ
      this._tileMap = /* @__PURE__ */ new Map();
      // "x,y" → entityId
      this._initialized = false;
    }
    init(world) {
      this._buildTileMap(world);
      this._recalculate(world);
    }
    update(world, delta) {
      this._timer += delta;
      if (this._timer < this._interval)
        return;
      this._timer = 0;
      if (!this._initialized) {
        this._buildTileMap(world);
      }
      this._recalculate(world);
    }
    // -------------------------------------------------------
    // タイルマップ構築
    // -------------------------------------------------------
    _buildTileMap(world) {
      this._tileMap.clear();
      for (const entity of world.entities) {
        const pos = entity.tryGetComponent(PositionComponent);
        const tileType = entity.tryGetComponent(TileTypeComponent);
        if (!pos || !tileType)
          continue;
        this._tileMap.set(`${pos.col},${pos.row}`, entity.id);
      }
      this._initialized = true;
    }
    // -------------------------------------------------------
    // 領土の再計算
    // -------------------------------------------------------
    _recalculate(world) {
      this._resetAllTerritories(world);
      const rangeEntities = world.query(PositionComponent, OwnerComponent, RangeComponent);
      for (const rangeEntity of rangeEntities) {
        const pos = rangeEntity.getComponent(PositionComponent);
        const owner = rangeEntity.getComponent(OwnerComponent);
        const range = rangeEntity.getComponent(RangeComponent);
        if (!this._isNationAlive(world, owner.nationId))
          continue;
        this._claimTiles(world, pos.col, pos.row, owner.nationId, range.range);
      }
    }
    // -------------------------------------------------------
    // 全タイルの TerritoryComponent をリセット
    // -------------------------------------------------------
    _resetAllTerritories(world) {
      for (const entity of world.entities) {
        if (!entity.hasComponent(TileTypeComponent))
          continue;
        const territory = entity.tryGetComponent(TerritoryComponent);
        if (territory) {
          territory.clear();
        }
      }
    }
    // -------------------------------------------------------
    // 指定座標から range タイル以内に所有権を付与
    // -------------------------------------------------------
    _claimTiles(world, cx, cy, nationId, range) {
      for (let dy = -range; dy <= range; dy++) {
        for (let dx = -range; dx <= range; dx++) {
          if (Math.sqrt(dx * dx + dy * dy) > range)
            continue;
          const tx = cx + dx;
          const ty = cy + dy;
          const entityId = this._tileMap.get(`${tx},${ty}`);
          if (entityId === void 0)
            continue;
          const entity = world.getEntity(entityId);
          if (!entity)
            continue;
          if (!entity.hasComponent(TileTypeComponent))
            continue;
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
    _isNationAlive(world, nationId) {
      const nations = world.query(NationComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        if (nation.nationId === nationId)
          return nation.alive;
      }
      return false;
    }
  };

  // src/components/BuildingComponent.ts
  var BuildingComponent = class extends Component {
    constructor(buildingType) {
      super();
      this.buildingType = buildingType;
    }
  };

  // src/components/ProductionComponent.ts
  var ProductionComponent = class extends Component {
    /**
     * @param kind      生産物の種別
     * @param amount    1回あたりの生産量（レベルで変動）
     * @param interval  生産間隔（秒）
     * @param timer     内部タイマー（経過秒）
     */
    constructor(kind, amount, interval, timer = 0) {
      super();
      this.kind = kind;
      this.amount = amount;
      this.interval = interval;
      this.timer = timer;
    }
  };

  // src/components/TargetComponent.ts
  var TargetComponent = class extends Component {
    constructor(targetEntityId) {
      super();
      this.targetEntityId = targetEntityId;
    }
  };

  // src/components/LevelComponent.ts
  var LevelComponent = class extends Component {
    constructor(level = 1, maxLevel = 5) {
      super();
      this.level = level;
      this.maxLevel = maxLevel;
    }
    get canLevelUp() {
      return this.level < this.maxLevel;
    }
  };

  // src/components/ExclusionRangeComponent.ts
  var ExclusionRangeComponent = class extends Component {
    constructor(exclusionRange) {
      super();
      this.exclusionRange = exclusionRange;
    }
  };

  // src/systems/BuildSystem.ts
  var PRODUCTION_CONFIG = {
    ["farm" /* Farm */]: { kind: "food", baseAmount: 10, interval: 5 },
    ["shop" /* Shop */]: { kind: "gold", baseAmount: 15, interval: 5 },
    ["barracks" /* Barracks */]: { kind: "soldiers", baseAmount: 5, interval: 8 },
    ["house" /* House */]: { kind: "population", baseAmount: 8, interval: 10 },
    ["outpost" /* Outpost */]: { kind: "none", baseAmount: 0, interval: 0 }
  };
  var BuildSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.BUILD;
    }
    // -------------------------------------------------------
    // update（毎フレームは何もしない。リクエスト駆動）
    // -------------------------------------------------------
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    update(_world, _delta) {
    }
    // -------------------------------------------------------
    // 建築可否チェック（UISystem から呼ぶ）
    // -------------------------------------------------------
    canBuild(world, nationId, tx, ty, buildingType) {
      console.log(
        `[BuildSystem] canBuild nationId=${nationId} tx=${tx} ty=${ty} type=${buildingType}`
      );
      const tileEntity = this._getTileAt(world, tx, ty);
      console.log(`[BuildSystem] tileEntity=${tileEntity?.id ?? "none"}`);
      if (!tileEntity)
        return { ok: false, reason: "\u30BF\u30A4\u30EB\u304C\u5B58\u5728\u3057\u307E\u305B\u3093" };
      const tileType = tileEntity.tryGetComponent(TileTypeComponent);
      console.log(`[BuildSystem] tileType=${tileType?.tileType ?? "none"}`);
      if (!tileType || !BUILDABLE_TILE_TYPES.has(tileType.tileType)) {
        return { ok: false, reason: "\u5EFA\u7BC9\u4E0D\u53EF\u80FD\u306A\u5730\u5F62\u3067\u3059" };
      }
      const existingBuilding = this._getBuildingAt(world, tx, ty);
      console.log(`[BuildSystem] existingBuilding=${existingBuilding?.id ?? "none"}`);
      if (existingBuilding) {
        return { ok: false, reason: "\u65E2\u306B\u5EFA\u7269\u304C\u3042\u308A\u307E\u3059" };
      }
      const resource = this._getNationResource(world, nationId);
      console.log(
        `[BuildSystem] gold=${resource?.gold ?? "none"} cost=${BUILDING_COST[buildingType]}`
      );
      if (!resource)
        return { ok: false, reason: "\u56FD\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093" };
      const cost = BUILDING_COST[buildingType];
      if (resource.gold < cost) {
        return { ok: false, reason: `\u8ECD\u8CC7\u91D1\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u307E\u3059\uFF08\u5FC5\u8981: ${cost}\uFF09` };
      }
      if (buildingType === "outpost" /* Outpost */) {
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
    build(world, nationId, tx, ty, buildingType, targetEntityId) {
      const check = this.canBuild(world, nationId, tx, ty, buildingType);
      if (!check.ok) {
        console.warn(`[BuildSystem] build \u5931\u6557: ${check.reason}`);
        return null;
      }
      const resource = this._getNationResource(world, nationId);
      if (!resource)
        return null;
      resource.gold -= BUILDING_COST[buildingType];
      const maxLevel = this._getMaxBuildingLevel(world, nationId);
      const config = PRODUCTION_CONFIG[buildingType];
      const color = NATION_COLORS[nationId] ?? "#ffffff";
      const entity = world.createEntity();
      entity.addComponent(new PositionComponent(tx, ty)).addComponent(new OwnerComponent(nationId)).addComponent(new BuildingComponent(buildingType)).addComponent(new LevelComponent(1, maxLevel)).addComponent(new TargetComponent(targetEntityId)).addComponent(new RenderComponent(color, BUILDING_ICONS[buildingType]));
      if (config.kind !== "none") {
        entity.addComponent(new ProductionComponent(config.kind, config.baseAmount, config.interval));
      }
      if (buildingType === "outpost" /* Outpost */) {
        entity.addComponent(new WallComponent(INITIAL_WALL_HP / 2, INITIAL_WALL_HP / 2)).addComponent(new RangeComponent(OUTPOST_BUILD_RANGE)).addComponent(new ExclusionRangeComponent(OUTPOST_EXCLUSION));
      }
      console.log(`[BuildSystem] \u5EFA\u7BC9\u5B8C\u4E86: ${buildingType} at (${tx},${ty}) nation=${nationId}`);
      return entity;
    }
    // -------------------------------------------------------
    // レベルアップ
    // -------------------------------------------------------
    canLevelUp(world, buildingEntityId, nationId) {
      const entity = world.getEntity(buildingEntityId);
      if (!entity)
        return { ok: false, reason: "\u5EFA\u7269\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093" };
      const level = entity.tryGetComponent(LevelComponent);
      const owner = entity.tryGetComponent(OwnerComponent);
      if (!level || !owner)
        return { ok: false, reason: "\u4E0D\u6B63\u306A\u5EFA\u7269\u3067\u3059" };
      if (owner.nationId !== nationId)
        return { ok: false, reason: "\u81EA\u56FD\u306E\u5EFA\u7269\u3067\u306F\u3042\u308A\u307E\u305B\u3093" };
      const maxLevel = this._getMaxBuildingLevel(world, nationId);
      if (level.level >= maxLevel) {
        return { ok: false, reason: `\u6587\u5316\u30EC\u30D9\u30EB\u304C\u4E0D\u8DB3\u3057\u3066\u3044\u307E\u3059\uFF08\u73FE\u4E0A\u9650: Lv${maxLevel}\uFF09` };
      }
      if (!level.canLevelUp) {
        return { ok: false, reason: "\u6700\u5927\u30EC\u30D9\u30EB\u306B\u9054\u3057\u3066\u3044\u307E\u3059" };
      }
      const cost = LEVELUP_COST[level.level] ?? 999999;
      const resource = this._getNationResource(world, nationId);
      if (!resource || resource.gold < cost) {
        return { ok: false, reason: `\u8ECD\u8CC7\u91D1\u4E0D\u8DB3\uFF08\u5FC5\u8981: ${cost}\uFF09` };
      }
      return { ok: true };
    }
    levelUp(world, buildingEntityId, nationId) {
      const check = this.canLevelUp(world, buildingEntityId, nationId);
      if (!check.ok) {
        console.warn(`[BuildSystem] levelUp \u5931\u6557: ${check.reason}`);
        return false;
      }
      const entity = world.getEntity(buildingEntityId);
      const level = entity.getComponent(LevelComponent);
      const resource = this._getNationResource(world, nationId);
      const cost = LEVELUP_COST[level.level] ?? 0;
      resource.gold -= cost;
      level.level += 1;
      const prod = entity.tryGetComponent(ProductionComponent);
      if (prod) {
        const config = PRODUCTION_CONFIG[entity.getComponent(BuildingComponent).buildingType];
        prod.amount = config.baseAmount * level.level;
      }
      console.log(`[BuildSystem] \u30EC\u30D9\u30EB\u30A2\u30C3\u30D7: entity=${buildingEntityId} \u2192 Lv${level.level}`);
      return true;
    }
    // -------------------------------------------------------
    // 建物の破棄
    // -------------------------------------------------------
    demolish(world, buildingEntityId, nationId) {
      const entity = world.getEntity(buildingEntityId);
      if (!entity)
        return false;
      const owner = entity.tryGetComponent(OwnerComponent);
      if (!owner || owner.nationId !== nationId)
        return false;
      world.destroyEntity(buildingEntityId);
      console.log(`[BuildSystem] \u7834\u68C4: entity=${buildingEntityId}`);
      return true;
    }
    // -------------------------------------------------------
    // ターゲット変更
    // -------------------------------------------------------
    changeTarget(world, buildingEntityId, nationId, newTargetEntityId) {
      const entity = world.getEntity(buildingEntityId);
      if (!entity)
        return false;
      const owner = entity.tryGetComponent(OwnerComponent);
      if (!owner || owner.nationId !== nationId)
        return false;
      const target = entity.tryGetComponent(TargetComponent);
      if (!target)
        return false;
      target.targetEntityId = newTargetEntityId;
      return true;
    }
    // -------------------------------------------------------
    // 指定国の城・拠点一覧を返す（UISystem / AISystem で使用）
    // -------------------------------------------------------
    getOwnedBases(world, nationId) {
      const result = [];
      const castles = world.query(PositionComponent, OwnerComponent, WallComponent);
      for (const e of castles) {
        if (e.getComponent(OwnerComponent).nationId === nationId) {
          if (!e.hasComponent(BuildingComponent))
            result.push(e);
        }
      }
      const outposts = world.query(PositionComponent, OwnerComponent, BuildingComponent);
      for (const e of outposts) {
        const b = e.getComponent(BuildingComponent);
        const o = e.getComponent(OwnerComponent);
        if (o.nationId === nationId && b.buildingType === "outpost" /* Outpost */) {
          result.push(e);
        }
      }
      return result;
    }
    // -------------------------------------------------------
    // 内部：建築範囲チェック（一般建物）
    // -------------------------------------------------------
    _checkNormalBuildRange(world, nationId, tx, ty) {
      const bases = this.getOwnedBases(world, nationId);
      for (const base of bases) {
        const pos = base.getComponent(PositionComponent);
        const range = base.getComponent(RangeComponent);
        const dist = this._euclidean(pos.col, pos.row, tx, ty);
        if (dist <= range.range)
          return { ok: true };
      }
      return { ok: false, reason: "\u5EFA\u7BC9\u7BC4\u56F2\u5916\u3067\u3059\uFF08\u57CE\u307E\u305F\u306F\u62E0\u70B9\u304B\u3089\u96E2\u308C\u3059\u304E\u3066\u3044\u307E\u3059\uFF09" };
    }
    _checkOutpostRange(world, nationId, tx, ty) {
      const bases = this.getOwnedBases(world, nationId);
      for (const base of bases) {
        const pos = base.getComponent(PositionComponent);
        const dist = this._euclidean(pos.col, pos.row, tx, ty);
        if (dist <= OUTPOST_EXCLUSION) {
          return {
            ok: false,
            reason: `\u65E2\u5B58\u306E\u57CE/\u62E0\u70B9\u304B\u3089 ${OUTPOST_EXCLUSION} \u30BF\u30A4\u30EB\u4EE5\u5185\u306B\u306F\u5EFA\u3066\u3089\u308C\u307E\u305B\u3093`
          };
        }
      }
      for (const base of bases) {
        const pos = base.getComponent(PositionComponent);
        const dist = this._euclidean(pos.col, pos.row, tx, ty);
        if (dist >= OUTPOST_REACH_MIN && dist <= OUTPOST_REACH_MAX) {
          return { ok: true };
        }
      }
      return {
        ok: false,
        reason: `\u62E0\u70B9\u306F\u57CE/\u62E0\u70B9\u304B\u3089 ${OUTPOST_REACH_MIN}\u301C${OUTPOST_REACH_MAX} \u30BF\u30A4\u30EB\u306E\u4F4D\u7F6E\u306B\u5EFA\u3066\u308B\u5FC5\u8981\u304C\u3042\u308A\u307E\u3059`
      };
    }
    // -------------------------------------------------------
    // 内部ユーティリティ
    // -------------------------------------------------------
    _getTileAt(world, tx, ty) {
      for (const entity of world.entities) {
        const pos = entity.tryGetComponent(PositionComponent);
        if (!pos || pos.col !== tx || pos.row !== ty)
          continue;
        if (entity.hasComponent(TileTypeComponent))
          return entity;
      }
      return void 0;
    }
    _getBuildingAt(world, tx, ty) {
      const buildings = world.query(PositionComponent, BuildingComponent);
      for (const entity of buildings) {
        const pos = entity.getComponent(PositionComponent);
        if (pos.col === tx && pos.row === ty)
          return entity;
      }
      return void 0;
    }
    _getNationResource(world, nationId) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        if (nation.nationId === nationId) {
          return entity.getComponent(ResourceComponent);
        }
      }
      return void 0;
    }
    _getMaxBuildingLevel(world, nationId) {
      const nations = world.query(NationComponent, CultureComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        if (nation.nationId === nationId) {
          return entity.getComponent(CultureComponent).maxBuildingLevel;
        }
      }
      return 1;
    }
    _euclidean(x1, y1, x2, y2) {
      return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
    }
  };

  // src/systems/ProductionSystem.ts
  var ProductionSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.PRODUCTION;
    }
    update(world, delta) {
      this._processProduction(world, delta);
      this._processFoodConsumption(world, delta);
    }
    // -------------------------------------------------------
    // 建物の生産処理
    // -------------------------------------------------------
    _processProduction(world, delta) {
      const buildings = world.query(
        BuildingComponent,
        ProductionComponent,
        OwnerComponent,
        TargetComponent,
        LevelComponent
      );
      for (const entity of buildings) {
        const prod = entity.getComponent(ProductionComponent);
        const owner = entity.getComponent(OwnerComponent);
        const target = entity.getComponent(TargetComponent);
        const level = entity.getComponent(LevelComponent);
        if (prod.kind === "none")
          continue;
        prod.timer += delta;
        if (prod.timer < prod.interval)
          continue;
        prod.timer -= prod.interval;
        const amount = prod.amount * level.level;
        const nationId = owner.nationId;
        const resource = this._getNationResource(world, nationId);
        if (!resource)
          continue;
        switch (prod.kind) {
          case "gold":
            resource.gold += amount;
            break;
          case "food":
            resource.food += amount;
            break;
          case "soldiers":
            resource.soldiers += amount;
            break;
          case "population":
            resource.population += amount;
            break;
        }
      }
    }
    // -------------------------------------------------------
    // 食料の維持コスト（毎フレーム）
    // -------------------------------------------------------
    _processFoodConsumption(world, delta) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        const resource = entity.getComponent(ResourceComponent);
        if (!nation.alive)
          continue;
        const consumption = resource.soldiers * FOOD_CONSUMPTION_PER_SOLDIER * delta + resource.population * FOOD_CONSUMPTION_PER_POPULATION * delta;
        resource.food = Math.max(0, resource.food - consumption);
      }
    }
    // -------------------------------------------------------
    // ユーティリティ
    // -------------------------------------------------------
    _getNationResource(world, nationId) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const e of nations) {
        if (e.getComponent(NationComponent).nationId === nationId) {
          return e.getComponent(ResourceComponent);
        }
      }
      return void 0;
    }
  };

  // src/components/SoldierGroupComponent.ts
  var SoldierGroupComponent = class extends Component {
    constructor(soldiers, isAttacking = false) {
      super();
      this.soldiers = soldiers;
      this.isAttacking = isAttacking;
    }
  };

  // src/components/MovementComponent.ts
  var MovementComponent = class extends Component {
    constructor(fromCol, fromRow, targetCol, targetRow, destinationEntityId, speed = 2, arrived = false) {
      super();
      this.fromCol = fromCol;
      this.fromRow = fromRow;
      this.targetCol = targetCol;
      this.targetRow = targetRow;
      this.destinationEntityId = destinationEntityId;
      this.speed = speed;
      this.arrived = arrived;
      this.currentCol = fromCol;
      this.currentRow = fromRow;
    }
  };

  // src/systems/TransferSystem.ts
  var TransferSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.TRANSFER;
      this._timer = 0;
    }
    update(world, delta) {
      this._timer += delta;
      if (this._timer < TRANSFER_INTERVAL)
        return;
      this._timer = 0;
      const outposts = world.query(
        BuildingComponent,
        OwnerComponent,
        TargetComponent,
        PositionComponent
      );
      for (const base of outposts) {
        const building = base.getComponent(BuildingComponent);
        if (building.buildingType !== "outpost" /* Outpost */)
          continue;
        const owner = base.getComponent(OwnerComponent);
        const target = base.getComponent(TargetComponent);
        if (target.targetEntityId === -1)
          continue;
        const destination = world.getEntity(target.targetEntityId);
        if (!destination)
          continue;
        const destOwner = destination.getComponent(OwnerComponent);
        if (destOwner && destOwner.nationId === owner.nationId)
          continue;
        const nationRes = this._getNationResource(world, owner.nationId);
        if (!nationRes || nationRes.soldiers < TRANSFER_MIN_SOLDIERS)
          continue;
        const sendCount = Math.floor(nationRes.soldiers * TRANSFER_RATIO);
        if (sendCount < TRANSFER_MIN_SOLDIERS)
          continue;
        nationRes.soldiers -= sendCount;
        const srcPos = base.getComponent(PositionComponent);
        const dstPos = destination.getComponent(PositionComponent);
        if (!dstPos)
          continue;
        this._spawnSoldierGroup(
          world,
          owner.nationId,
          sendCount,
          srcPos.col,
          srcPos.row,
          dstPos.col,
          dstPos.row,
          target.targetEntityId
        );
      }
    }
    _spawnSoldierGroup(world, nationId, soldiers, fromCol, fromRow, toCol, toRow, destinationEntityId) {
      const color = this._getNationColor(world, nationId);
      const entity = world.createEntity();
      entity.addComponent(new PositionComponent(fromCol, fromRow));
      entity.addComponent(new OwnerComponent(nationId));
      entity.addComponent(new SoldierGroupComponent(soldiers));
      entity.addComponent(
        new MovementComponent(fromCol, fromRow, toCol, toRow, destinationEntityId, SOLDIER_MOVE_SPEED)
      );
      entity.addComponent(new RenderComponent(color, "\u2694\uFE0F"));
      console.log(
        `[TransferSystem] \u6D3E\u9063 nationId=${nationId} soldiers=${soldiers} (${fromCol},${fromRow})\u2192(${toCol},${toRow})`
      );
    }
    _getNationResource(world, nationId) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const n of nations) {
        if (n.getComponent(NationComponent).nationId === nationId) {
          return n.getComponent(ResourceComponent);
        }
      }
      return null;
    }
    _getNationColor(world, nationId) {
      const nations = world.query(NationComponent);
      for (const n of nations) {
        const nc = n.getComponent(NationComponent);
        if (nc.nationId === nationId)
          return nc.color;
      }
      return "#ffffff";
    }
  };

  // src/systems/FoodPenaltySystem.ts
  var FoodPenaltySystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.FOOD_PENALTY;
      /**
       * 国ごとの食料不足継続タイマー。
       * key: nationId, value: { soldierTimer, populationTimer }
       */
      this._timers = /* @__PURE__ */ new Map();
    }
    update(world, delta) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        const resource = entity.getComponent(ResourceComponent);
        if (!nation.alive)
          continue;
        if (resource.food > 0) {
          this._timers.delete(nation.nationId);
          continue;
        }
        if (!this._timers.has(nation.nationId)) {
          this._timers.set(nation.nationId, {
            soldierTimer: 0,
            populationTimer: 0
          });
        }
        const timer = this._timers.get(nation.nationId);
        timer.soldierTimer += delta;
        timer.populationTimer += delta;
        if (timer.soldierTimer >= FOOD_PENALTY_SOLDIER_INTERVAL) {
          timer.soldierTimer -= FOOD_PENALTY_SOLDIER_INTERVAL;
          resource.soldiers = Math.max(0, resource.soldiers - FOOD_PENALTY_SOLDIER_AMOUNT);
        }
        if (timer.populationTimer >= FOOD_PENALTY_POPULATION_INTERVAL) {
          timer.populationTimer -= FOOD_PENALTY_POPULATION_INTERVAL;
          resource.population = Math.max(0, resource.population - FOOD_PENALTY_POPULATION_AMOUNT);
          if (nation.isPlayer) {
            console.warn(`[FoodPenaltySystem] \u98DF\u6599\u4E0D\u8DB3\uFF01\u4EBA\u53E3\u304C\u6E1B\u5C11\u3057\u307E\u3057\u305F: ${resource.population}`);
          }
        }
      }
    }
  };

  // src/systems/CultureSystem.ts
  var CultureSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.CULTURE;
      /** 更新間隔（秒）：毎フレーム計算は不要 */
      this._timer = 0;
      this._interval = 1;
    }
    update(world, delta) {
      this._timer += delta;
      if (this._timer < this._interval)
        return;
      this._timer = 0;
      this._updateCulture(world);
    }
    // -------------------------------------------------------
    // 文化レベルの更新
    // -------------------------------------------------------
    _updateCulture(world) {
      const nations = world.query(NationComponent, ResourceComponent, CultureComponent);
      for (const entity of nations) {
        const nation = entity.getComponent(NationComponent);
        const resource = entity.getComponent(ResourceComponent);
        const culture = entity.getComponent(CultureComponent);
        if (!nation.alive)
          continue;
        const officials = this._calcOfficials(resource.population);
        culture.generals = officials.generals;
        culture.officials = officials.officials;
        culture.cultureLevel = culture.generals + culture.officials;
        const newMaxLevel = this._calcMaxBuildingLevel(culture.cultureLevel);
        culture.maxBuildingLevel = newMaxLevel;
        this._updateBuildingMaxLevels(world, nation.nationId, newMaxLevel);
      }
    }
    // -------------------------------------------------------
    // 人口 → 将軍・内政官数
    // -------------------------------------------------------
    _calcOfficials(population) {
      let result = POPULATION_TO_OFFICIALS[0];
      for (const entry of POPULATION_TO_OFFICIALS) {
        if (population >= entry.population) {
          result = entry;
        }
      }
      return { generals: result.generals, officials: result.officials };
    }
    // -------------------------------------------------------
    // 文化レベル → 施設最大レベル
    // -------------------------------------------------------
    _calcMaxBuildingLevel(cultureLevel) {
      let maxLevel = 1;
      for (const entry of CULTURE_TO_MAX_BUILDING_LEVEL) {
        if (cultureLevel >= entry.cultureLevel) {
          maxLevel = entry.maxBuildingLevel;
        }
      }
      return maxLevel;
    }
    // -------------------------------------------------------
    // 既存建物の maxLevel を更新
    // -------------------------------------------------------
    _updateBuildingMaxLevels(world, nationId, newMaxLevel) {
      const buildings = world.query(BuildingComponent, OwnerComponent, LevelComponent);
      for (const entity of buildings) {
        const owner = entity.getComponent(OwnerComponent);
        if (owner.nationId !== nationId)
          continue;
        const level = entity.getComponent(LevelComponent);
        level.maxLevel = newMaxLevel;
        if (level.level > newMaxLevel) {
          level.level = newMaxLevel;
        }
      }
    }
  };

  // src/systems/RenderSystem.ts
  var RenderSystem = class extends System {
    constructor(ctx, camera, canvas) {
      super();
      this.priority = SYSTEM_PRIORITY.RENDER;
      this.isPaused = false;
      this.buildHighlight = null;
      this._ctx = ctx;
      this._camera = camera;
      this._canvas = canvas;
    }
    update(world, _delta) {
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
      this._drawSoldierGroups(world, ctx, cam);
      this._drawHud(world, ctx, cam);
      if (this.isPaused) {
        this._drawPauseOverlay(ctx, canvas);
      }
    }
    // -------------------------------------------------------
    // タイル描画
    // -------------------------------------------------------
    _drawTiles(world, ctx, cam, startCol, startRow, endCol, endRow) {
      const tiles = world.query(PositionComponent, TileTypeComponent, RenderComponent);
      for (const entity of tiles) {
        const pos = entity.getComponent(PositionComponent);
        const render = entity.getComponent(RenderComponent);
        if (!render.visible)
          continue;
        if (pos.col < startCol || pos.col > endCol)
          continue;
        if (pos.row < startRow || pos.row > endRow)
          continue;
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
    _drawTerritory(world, ctx, cam, startCol, startRow, endCol, endRow) {
      const tiles = world.query(PositionComponent, TileTypeComponent, TerritoryComponent);
      for (const entity of tiles) {
        const pos = entity.getComponent(PositionComponent);
        const territory = entity.getComponent(TerritoryComponent);
        if (pos.col < startCol || pos.col > endCol)
          continue;
        if (pos.row < startRow || pos.row > endRow)
          continue;
        if (territory.ownerIds.length === 0)
          continue;
        if (territory.isContested)
          continue;
        if (!territory.isSoleClaimed)
          continue;
        const color = NATION_COLORS[territory.soleOwnerId];
        if (!color)
          continue;
        const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);
        ctx.fillStyle = this._hexToRgba(color, TERRITORY_ALPHA);
        ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        this._drawTerritoryBorder(world, ctx, pos.col, pos.row, territory.soleOwnerId, sx, sy, color);
      }
    }
    _drawTerritoryBorder(world, ctx, tx, ty, nationId, sx, sy, color) {
      const neighbors = [
        { dx: 0, dy: -1, side: "top" },
        { dx: 0, dy: 1, side: "bottom" },
        { dx: -1, dy: 0, side: "left" },
        { dx: 1, dy: 0, side: "right" }
      ];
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
    _getTerritoryAt(world, tx, ty) {
      const tiles = world.query(PositionComponent, TerritoryComponent);
      for (const entity of tiles) {
        const pos = entity.getComponent(PositionComponent);
        if (pos.col === tx && pos.row === ty) {
          return entity.getComponent(TerritoryComponent);
        }
      }
      return void 0;
    }
    // -------------------------------------------------------
    // 建築ハイライト
    // -------------------------------------------------------
    _drawBuildHighlight(ctx, cam) {
      if (!this.buildHighlight)
        return;
      const { cx, cy, range, nationId } = this.buildHighlight;
      const color = NATION_COLORS[nationId] ?? "#ffffff";
      for (let dy = -range; dy <= range; dy++) {
        for (let dx = -range; dx <= range; dx++) {
          if (Math.sqrt(dx * dx + dy * dy) > range)
            continue;
          const { sx, sy } = cam.worldToScreen((cx + dx) * TILE_SIZE, (cy + dy) * TILE_SIZE);
          ctx.fillStyle = this._hexToRgba(color, BUILD_HIGHLIGHT_ALPHA);
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        }
      }
    }
    // -------------------------------------------------------
    // 建物描画
    // -------------------------------------------------------
    _drawBuildings(world, ctx, cam, startCol, startRow, endCol, endRow) {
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
        if (pos.col < startCol || pos.col > endCol)
          continue;
        if (pos.row < startRow || pos.row > endRow)
          continue;
        const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);
        const color = NATION_COLORS[owner.nationId] ?? "#fff";
        ctx.fillStyle = "rgba(0,0,0,0.5)";
        ctx.beginPath();
        ctx.arc(sx + TILE_SIZE / 2, sy + TILE_SIZE / 2, TILE_SIZE * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${TILE_SIZE * 0.45}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(render.iconText, sx + TILE_SIZE / 2, sy + TILE_SIZE / 2 - 2);
        ctx.fillStyle = color;
        ctx.font = `bold ${TILE_SIZE * 0.22}px monospace`;
        ctx.textAlign = "right";
        ctx.textBaseline = "bottom";
        ctx.fillText(`Lv${level.level}`, sx + TILE_SIZE - 3, sy + TILE_SIZE - 2);
        const wall = entity.tryGetComponent(WallComponent);
        if (wall) {
          this._drawHpBar(ctx, sx + 2, sy + TILE_SIZE - 10, TILE_SIZE - 4, 6, wall.ratio, color);
        }
      }
    }
    // -------------------------------------------------------
    // 城描画
    // -------------------------------------------------------
    _drawCastles(world, ctx, cam, startCol, startRow, endCol, endRow) {
      const castles = world.query(PositionComponent, OwnerComponent, WallComponent, RenderComponent);
      for (const entity of castles) {
        if (entity.hasComponent(BuildingComponent))
          continue;
        const pos = entity.getComponent(PositionComponent);
        const owner = entity.getComponent(OwnerComponent);
        const wall = entity.getComponent(WallComponent);
        const render = entity.getComponent(RenderComponent);
        if (pos.col < startCol || pos.col > endCol)
          continue;
        if (pos.row < startRow || pos.row > endRow)
          continue;
        const { sx, sy } = cam.worldToScreen(pos.col * TILE_SIZE, pos.row * TILE_SIZE);
        const color = NATION_COLORS[owner.nationId] ?? "#ffffff";
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.font = `${TILE_SIZE * 0.6}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(render.iconText || "\u{1F3EF}", sx + TILE_SIZE / 2, sy + TILE_SIZE / 2 - 4);
        this._drawHpBar(ctx, sx + 2, sy + TILE_SIZE - 10, TILE_SIZE - 4, 7, wall.ratio, color);
      }
    }
    // -------------------------------------------------------
    // HP バー
    // -------------------------------------------------------
    _drawHpBar(ctx, x, y, width, height, ratio, color) {
      ctx.fillStyle = "rgba(0,0,0,0.5)";
      ctx.fillRect(x, y, width, height);
      ctx.fillStyle = color;
      ctx.fillRect(x, y, width * Math.max(0, ratio), height);
      ctx.strokeStyle = "rgba(0,0,0,0.6)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, width, height);
    }
    _drawSoldierGroups(world, ctx, cam) {
      const groups = world.query(SoldierGroupComponent, MovementComponent, RenderComponent);
      for (const entity of groups) {
        const mv = entity.getComponent(MovementComponent);
        const sg = entity.getComponent(SoldierGroupComponent);
        const rc = entity.getComponent(RenderComponent);
        const screenX = mv.currentCol * TILE_SIZE - cam.x;
        const screenY = mv.currentRow * TILE_SIZE - cam.y;
        if (screenX < -TILE_SIZE || screenX > ctx.canvas.width + TILE_SIZE || screenY < -TILE_SIZE || screenY > ctx.canvas.height + TILE_SIZE)
          continue;
        const cx = screenX + TILE_SIZE / 2;
        const cy = screenY + TILE_SIZE / 2;
        ctx.save();
        ctx.fillStyle = rc.color + "bb";
        ctx.beginPath();
        ctx.arc(cx, cy, TILE_SIZE * 0.38, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = `${TILE_SIZE * 0.45}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(rc.iconText, cx, cy - 2);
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
    _drawHud(world, ctx, cam) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.fillRect(8, 8, 300, 52);
      ctx.fillStyle = "#fff";
      ctx.font = "13px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`Camera: (${cam.x.toFixed(0)}, ${cam.y.toFixed(0)})`, 16, 14);
      ctx.fillText(`Entities: ${world.entityCount}  [Space] Pause`, 16, 34);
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
          `${nation.name}  \u{1F4B0}${resource.gold}  \u{1F33E}${resource.food}  \u{1F465}${resource.population}`,
          panelX + 24,
          y
        );
      });
    }
    // -------------------------------------------------------
    // 一時停止オーバーレイ
    // -------------------------------------------------------
    _drawPauseOverlay(ctx, canvas) {
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 36px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("\u23F8  PAUSED", canvas.width / 2, canvas.height / 2);
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#aaa";
      ctx.fillText("Space \u30AD\u30FC\u3067\u518D\u958B", canvas.width / 2, canvas.height / 2 + 44);
    }
    // -------------------------------------------------------
    // ユーティリティ
    // -------------------------------------------------------
    _hexToRgba(hex, alpha) {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return `rgba(${r},${g},${b},${alpha})`;
    }
  };

  // src/systems/UISystem.ts
  var UISystem = class extends System {
    constructor(canvas, ctx, camera, buildSystem, renderSystem, gameState) {
      super();
      this.priority = SYSTEM_PRIORITY.UI;
      // ← 追加
      this._menu = { type: "none" };
      // マウス座標（mousemove で常時更新）
      this._mouseX = 0;
      this._mouseY = 0;
      // クリックキュー：update() 内で消費する
      this._clickQueue = [];
      // ターゲット選択モード
      this._targetSelectMode = null;
      /** 今フレームで処理したクリック座標（ボタン判定に使う） */
      this._lastClick = null;
      this._canvas = canvas;
      this._ctx = ctx;
      this._camera = camera;
      this._buildSystem = buildSystem;
      this._renderSystem = renderSystem;
      this._gameState = gameState;
      canvas.addEventListener("mousemove", (e) => {
        const rect = canvas.getBoundingClientRect();
        this._mouseX = e.clientX - rect.left;
        this._mouseY = e.clientY - rect.top;
      });
      canvas.addEventListener("click", (e) => {
        const rect = canvas.getBoundingClientRect();
        this._clickQueue.push({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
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
    _processClick(sx, sy, world) {
      console.log("click sx,sy:", sx, sy);
      const tile = this._camera.screenToTile(sx, sy);
      console.log("tile tx,ty:", tile);
      const building1 = this._buildSystem._getBuildingAt(world, tile.tx, tile.ty);
      console.log("building:", building1?.id);
      if (this._targetSelectMode) {
        this._handleTargetSelect(sx, sy, world);
        this._lastClick = null;
        return;
      }
      if (this._menu.type === "build" || this._menu.type === "building") {
        return;
      }
      const { tx, ty } = this._camera.screenToTile(sx, sy);
      const building = this._buildSystem._getBuildingAt(world, tx, ty);
      console.log("building:", building?.id, building?.getComponent(BuildingComponent)?.buildingType);
      if (building) {
        const owner = building.tryGetComponent(OwnerComponent);
        if (owner?.nationId === PLAYER_NATION_ID) {
          this._menu = { type: "building", entityId: building.id, tx: sx, ty: sy };
          this._lastClick = null;
          return;
        }
      }
      this._menu = { type: "build", tx, ty };
      this._lastClick = null;
    }
    // -------------------------------------------------------
    // ターゲット選択
    // -------------------------------------------------------
    _handleTargetSelect(sx, sy, world) {
      if (!this._targetSelectMode)
        return;
      const { tx, ty } = this._camera.screenToTile(sx, sy);
      const { buildingEntityId, nationId } = this._targetSelectMode;
      const targetEntity = this._getBaseAt(world, tx, ty);
      if (targetEntity) {
        const targetOwner = targetEntity.getComponent(OwnerComponent);
        if (targetOwner && targetOwner.nationId === nationId) {
          console.warn("[UISystem] \u81EA\u56FD\u306E\u5EFA\u7269\u306F\u30BF\u30FC\u30B2\u30C3\u30C8\u306B\u8A2D\u5B9A\u3067\u304D\u307E\u305B\u3093");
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
            `[UISystem] \u30BF\u30FC\u30B2\u30C3\u30C8\u8A2D\u5B9A\u6210\u529F`,
            `buildingEntityId=${buildingEntityId}`,
            `\u2192 targetEntityId=${targetEntity.id}`,
            `(${tx}, ${ty})`
          );
        } else {
          console.warn("[UISystem] changeTarget \u5931\u6557");
        }
      } else {
        console.log(`[UISystem] (${tx}, ${ty}) \u306B\u30D9\u30FC\u30B9\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093`);
      }
      this._targetSelectMode = null;
    }
    // -------------------------------------------------------
    // 建物操作メニュー描画
    // -------------------------------------------------------
    _drawBuildMenu(world, tx, ty) {
      const ctx = this._ctx;
      const { sx, sy } = this._camera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);
      const panelW = 210;
      const itemH = 38;
      const items = [
        "farm" /* Farm */,
        "shop" /* Shop */,
        "barracks" /* Barracks */,
        "house" /* House */,
        "outpost" /* Outpost */
      ];
      const panelH = items.length * itemH + 52;
      const menuX = Math.min(sx + TILE_SIZE + 4, this._canvas.width - panelW - 8);
      const menuY = Math.min(sy, this._canvas.height - panelH - 8);
      ctx.fillStyle = "rgba(15,15,25,0.94)";
      this._roundRect(ctx, menuX, menuY, panelW, panelH, 8);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.25)";
      ctx.lineWidth = 1;
      this._roundRect(ctx, menuX, menuY, panelW, panelH, 8);
      ctx.stroke();
      ctx.fillStyle = "#ddd";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(`\u5EFA\u7BC9  (${tx}, ${ty})`, menuX + 12, menuY + 12);
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(menuX + 8, menuY + 32);
      ctx.lineTo(menuX + panelW - 8, menuY + 32);
      ctx.stroke();
      const resource = this._getPlayerResource(world);
      const gold = resource?.gold ?? 0;
      let buttonClicked = false;
      items.forEach((type, i) => {
        const itemY = menuY + 38 + i * itemH;
        const cost = BUILDING_COST[type];
        const canAff = gold >= cost;
        const check = this._buildSystem.canBuild(world, PLAYER_NATION_ID, tx, ty, type);
        const enabled = check.ok;
        const hovered = this._isHover(menuX + 4, itemY + 2, panelW - 8, itemH - 4);
        if (hovered) {
          ctx.fillStyle = enabled ? "rgba(255,255,255,0.14)" : "rgba(255,0,0,0.07)";
          this._roundRect(ctx, menuX + 4, itemY + 2, panelW - 8, itemH - 4, 4);
          ctx.fill();
        }
        ctx.font = "16px sans-serif";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = enabled ? "#fff" : "#555";
        ctx.fillText(`${this._icon(type)} ${BUILDING_NAMES[type]}`, menuX + 12, itemY + itemH / 2);
        ctx.font = "12px monospace";
        ctx.textAlign = "right";
        ctx.fillStyle = canAff ? "#f0c040" : "#c04040";
        ctx.fillText(`\u{1F4B0}${cost}`, menuX + panelW - 12, itemY + itemH / 2);
        if (!enabled) {
          ctx.font = "10px sans-serif";
          ctx.fillStyle = "#884444";
          ctx.textAlign = "left";
          ctx.fillText(check.reason.slice(0, 22), menuX + 12, itemY + itemH - 8);
        }
        if (enabled && this._consumeClickAt(menuX + 4, itemY + 2, panelW - 8, itemH - 4)) {
          buttonClicked = true;
          this._executeBuild(world, tx, ty, type);
        }
      });
      ctx.fillStyle = "#555";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      ctx.fillText("\u53F3\u30AF\u30EA\u30C3\u30AF\u3067\u9589\u3058\u308B", menuX + panelW / 2, menuY + panelH - 4);
      if (!buttonClicked) {
        const c = this._lastClick;
        if (c) {
          const inside = c.x >= menuX && c.x <= menuX + panelW && c.y >= menuY && c.y <= menuY + panelH;
          console.log(
            `[UISystem] \u9589\u3058\u308B\u5224\u5B9A click=(${c.x},${c.y}) panel=(${menuX},${menuY},${panelW},${panelH}) inside=${inside}`
          );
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
    _drawBuildingMenu(world, entityId) {
      if (this._menu.type !== "building")
        return;
      const entity = world.getEntity(entityId);
      if (entity == null) {
        this._menu = { type: "none" };
        return;
      }
      const building = entity.getComponent(BuildingComponent);
      console.log("buildingType:", building?.buildingType, "Outpost:", "outpost" /* Outpost */);
      const level = entity.getComponent(LevelComponent);
      const owner = entity.getComponent(OwnerComponent);
      const pos = entity.getComponent(PositionComponent);
      if (!building || !level || !owner || !pos)
        return;
      const nationEntity = world.query(NationComponent).find((e) => e.getComponent(NationComponent).nationId === owner.nationId);
      const resource = nationEntity?.getComponent(ResourceComponent);
      const culture = nationEntity?.getComponent(CultureComponent);
      if (!resource || !culture)
        return;
      const canvas = this._canvas;
      const panelW = 220;
      const panelH = 200;
      console.log("menu pos", this._menu.tx, this._menu.ty);
      const menuX = Math.max(0, Math.min(this._menu.tx, canvas.width - panelW - 8));
      const menuY = Math.max(0, Math.min(this._menu.ty, canvas.height - panelH - 8));
      const ctx = this._ctx;
      ctx.fillStyle = "rgba(20,20,30,0.92)";
      ctx.strokeStyle = "#aaa";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(menuX, menuY, panelW, panelH, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        `${this.buildingLabel(building.buildingType)} Lv${level.level}`,
        menuX + 12,
        menuY + 22
      );
      const canLevelUp = level.level < Math.min(level.maxLevel, culture.maxBuildingLevel);
      const levelUpCost = 100 * level.level;
      const btnX = menuX + 12;
      const btnW = panelW - 24;
      const btnH = 36;
      const isOutpost = building.buildingType === "outpost" /* Outpost */;
      const buttons = isOutpost ? [
        {
          label: "\u653B\u6483\u5BFE\u8C61\u3092\u8A2D\u5B9A",
          sub: "\u30AF\u30EA\u30C3\u30AF\u3067\u6575\u62E0\u70B9\u3092\u6307\u5B9A",
          enabled: true,
          y: menuY + 40,
          action: "set_target"
        },
        {
          label: "\u89E3\u4F53",
          sub: "\u62E0\u70B9\u3092\u64A4\u53BB",
          enabled: true,
          y: menuY + 84,
          action: "demolish"
        },
        {
          label: "\u9589\u3058\u308B",
          sub: "",
          enabled: true,
          y: menuY + 128,
          action: "close"
        }
      ] : [
        {
          label: "\u30EC\u30D9\u30EB\u30A2\u30C3\u30D7",
          sub: `\u{1F4B0}${levelUpCost}`,
          enabled: canLevelUp && resource.gold >= levelUpCost,
          y: menuY + 40,
          action: "levelup"
        },
        {
          label: "\u89E3\u4F53",
          sub: "\u5EFA\u7269\u3092\u64A4\u53BB",
          enabled: true,
          y: menuY + 84,
          action: "demolish"
        },
        {
          label: "\u9589\u3058\u308B",
          sub: "",
          enabled: true,
          y: menuY + 128,
          action: "close"
        }
      ];
      let buttonClicked = false;
      buttons.forEach(({ label, sub, enabled, y, action }) => {
        ctx.fillStyle = enabled ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.02)";
        ctx.beginPath();
        ctx.roundRect(btnX, y, btnW, btnH, 6);
        ctx.fill();
        ctx.fillStyle = enabled ? "#fff" : "#666";
        ctx.font = "bold 13px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(label, btnX + 10, y + 16);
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
      if (!buttonClicked) {
        const c = this._lastClick;
        if (c) {
          const inside = c.x >= menuX && c.x <= menuX + panelW && c.y >= menuY && c.y <= menuY + panelH;
          if (!inside) {
            this._lastClick = null;
            this._menu = { type: "none" };
          }
        }
      }
    }
    _handleBuildingAction(world, entityId, action) {
      switch (action) {
        case "levelup": {
          const entity = world.getEntity(entityId);
          if (!entity)
            break;
          const level = entity.getComponent(LevelComponent);
          const owner = entity.getComponent(OwnerComponent);
          if (!level || !owner)
            break;
          const cost = 100 * level.level;
          const nationEntity = world.query(NationComponent).find((e) => e.getComponent(NationComponent).nationId === owner.nationId);
          const resource = nationEntity?.getComponent(ResourceComponent);
          if (!resource || resource.gold < cost)
            break;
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
          if (!entity)
            break;
          const owner = entity.getComponent(OwnerComponent);
          if (!owner)
            break;
          this._targetSelectMode = {
            buildingEntityId: entityId,
            nationId: owner.nationId
          };
          break;
        }
        case "close":
        default:
          break;
      }
      this._menu = { type: "none" };
      this._lastClick = null;
    }
    // -------------------------------------------------------
    // 建築実行
    // -------------------------------------------------------
    _executeBuild(world, tx, ty, type) {
      console.log(`[UISystem] _executeBuild tx=${tx} ty=${ty} type=${type}`);
      const castle = this._getPlayerCastle(world);
      console.log(`[UISystem] castle=${castle?.id ?? "none"}`);
      if (!castle) {
        console.warn("[UISystem] \u30D7\u30EC\u30A4\u30E4\u30FC\u306E\u57CE\u304C\u898B\u3064\u304B\u308A\u307E\u305B\u3093");
        return;
      }
      const result = this._buildSystem.build(world, PLAYER_NATION_ID, tx, ty, type, castle.id);
      console.log(`[UISystem] build result=${result?.id ?? "null"}`);
      this._menu = { type: "none" };
    }
    // -------------------------------------------------------
    // ターゲット選択ヒント
    // -------------------------------------------------------
    _drawTargetSelectHint() {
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
      ctx.fillText("\u{1F3AF} \u30BF\u30FC\u30B2\u30C3\u30C8\u306B\u3059\u308B\u57CE / \u62E0\u70B9\u3092\u30AF\u30EA\u30C3\u30AF", x + w / 2, y + h / 2);
    }
    // -------------------------------------------------------
    // メニュー境界チェック（メニュー外クリックで閉じるため）
    // -------------------------------------------------------
    _isInsideBuildMenuPanel(world, tx, ty, sx, sy) {
      const { sx: ox, sy: oy } = this._camera.worldToScreen(tx * TILE_SIZE, ty * TILE_SIZE);
      const panelW = 210;
      const panelH = 5 * 38 + 52;
      const menuX = Math.min(ox + TILE_SIZE + 4, this._canvas.width - panelW - 8);
      const menuY = Math.min(oy, this._canvas.height - panelH - 8);
      return sx >= menuX && sx <= menuX + panelW && sy >= menuY && sy <= menuY + panelH;
    }
    _isInsideBuildingMenuPanel(tx, ty, sx, sy) {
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
    _consumeClickAt(bx, by, bw, bh) {
      const c = this._lastClick;
      if (!c)
        return false;
      const hit = c.x >= bx && c.x <= bx + bw && c.y >= by && c.y <= by + bh;
      if (hit) {
        this._lastClick = null;
        return true;
      }
      return false;
    }
    // -------------------------------------------------------
    // update の冒頭で呼ぶクリックキュー処理を修正
    // -------------------------------------------------------
    // ※ update() を以下に完全置き換え
    // （_lastClick の管理を追加）
    update(world, _delta) {
      const click = this._clickQueue.shift() ?? null;
      this._lastClick = click;
      if (click) {
        this._processClick(click.x, click.y, world);
      }
      this._clickQueue = [];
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
    _isHover(bx, by, bw, bh) {
      return this._mouseX >= bx && this._mouseX <= bx + bw && this._mouseY >= by && this._mouseY <= by + bh;
    }
    // -------------------------------------------------------
    // ユーティリティ
    // -------------------------------------------------------
    _getPlayerCastle(world) {
      const castles = world.query(PositionComponent, OwnerComponent, WallComponent);
      for (const e of castles) {
        const o = e.getComponent(OwnerComponent);
        if (o.nationId === PLAYER_NATION_ID && !e.hasComponent(BuildingComponent)) {
          return e;
        }
      }
      return void 0;
    }
    _getBaseAt(world, tx, ty, nationId) {
      const bases = world.query(PositionComponent, OwnerComponent);
      for (const e of bases) {
        const pos = e.getComponent(PositionComponent);
        if (pos.col !== tx || pos.row !== ty)
          continue;
        if (nationId !== void 0) {
          const own = e.getComponent(OwnerComponent);
          if (own.nationId !== nationId)
            continue;
        }
        const isBase = !e.hasComponent(BuildingComponent) || e.getComponent(BuildingComponent).buildingType === "outpost" /* Outpost */;
        if (isBase)
          return e;
      }
      return void 0;
    }
    _getPlayerResource(world) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const e of nations) {
        if (e.getComponent(NationComponent).nationId === PLAYER_NATION_ID) {
          return e.getComponent(ResourceComponent);
        }
      }
      return void 0;
    }
    _icon(type) {
      const m = {
        ["farm" /* Farm */]: "\u{1F33E}",
        ["shop" /* Shop */]: "\u{1F3EA}",
        ["barracks" /* Barracks */]: "\u2694\uFE0F",
        ["house" /* House */]: "\u{1F3E0}",
        ["outpost" /* Outpost */]: "\u{1F5FC}"
      };
      return m[type] ?? "?";
    }
    _roundRect(ctx, x, y, w, h, r) {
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
    _drawGameResult() {
      const state = this._gameState.state;
      if (state !== "win" && state !== "lose")
        return;
      const ctx = this._ctx;
      const w = this._canvas.width;
      const h = this._canvas.height;
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(0, 0, w, h);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "bold 72px sans-serif";
      ctx.fillStyle = state === "win" ? "#ffd700" : "#ff4444";
      ctx.fillText(state === "win" ? "\u{1F389} \u52DD\u5229\uFF01" : "\u{1F480} \u6557\u5317", w / 2, h / 2);
      ctx.font = "24px sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("\u30EA\u30ED\u30FC\u30C9\u3067\u518D\u30B9\u30BF\u30FC\u30C8", w / 2, h / 2 + 80);
    }
    buildingLabel(type) {
      switch (type) {
        case "farm" /* Farm */:
          return "\u7551";
        case "shop" /* Shop */:
          return "\u5546\u5E97";
        case "barracks" /* Barracks */:
          return "\u5175\u820E";
        case "house" /* House */:
          return "\u4F4F\u5C45";
        case "outpost" /* Outpost */:
          return "\u62E0\u70B9";
        default:
          return "\u5EFA\u7269";
      }
    }
  };

  // src/systems/ScrollSystem.ts
  var ScrollSystem = class extends System {
    constructor(camera, canvas) {
      super();
      this.priority = SYSTEM_PRIORITY.SCROLL;
      this._mouseX = 0;
      this._mouseY = 0;
      this._camera = camera;
      canvas.addEventListener("mousemove", (e) => {
        this._mouseX = e.clientX;
        this._mouseY = e.clientY;
      });
    }
    update(_world, delta) {
      this._camera.update(this._mouseX, this._mouseY, delta);
    }
  };

  // src/systems/MovementSystem.ts
  var MovementSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.MOVEMENT;
    }
    update(world, delta) {
      const groups = world.query(MovementComponent, PositionComponent, SoldierGroupComponent);
      for (const entity of groups) {
        const mv = entity.getComponent(MovementComponent);
        const pos = entity.getComponent(PositionComponent);
        const sg = entity.getComponent(SoldierGroupComponent);
        if (mv.arrived)
          continue;
        const dcol = mv.targetCol - mv.currentCol;
        const drow = mv.targetRow - mv.currentRow;
        const dist = Math.sqrt(dcol * dcol + drow * drow);
        if (dist <= ARRIVAL_THRESHOLD) {
          mv.currentCol = mv.targetCol;
          mv.currentRow = mv.targetRow;
          pos.col = Math.round(mv.targetCol);
          pos.row = Math.round(mv.targetRow);
          mv.arrived = true;
        } else {
          const step = mv.speed * delta;
          const ratio = Math.min(step / dist, 1);
          mv.currentCol += dcol * ratio;
          mv.currentRow += drow * ratio;
          pos.col = Math.round(mv.currentCol);
          pos.row = Math.round(mv.currentRow);
        }
        if (!mv.arrived) {
          sg.soldiers -= SOLDIER_ATTRITION_RATE * delta;
          if (sg.soldiers < 1) {
            world.destroyEntity(entity.id);
          }
        }
      }
    }
  };

  // src/systems/CombatSystem.ts
  var CombatSystem = class extends System {
    constructor() {
      super(...arguments);
      this.priority = SYSTEM_PRIORITY.COMBAT;
    }
    update(world, delta) {
      const arrivedGroups = world.query(MovementComponent, SoldierGroupComponent, OwnerComponent).filter((e) => e.getComponent(MovementComponent).arrived);
      for (const attacker of arrivedGroups) {
        const mv = attacker.getComponent(MovementComponent);
        const sg = attacker.getComponent(SoldierGroupComponent);
        const attackerOwner = attacker.getComponent(OwnerComponent);
        const destination = world.getEntity(mv.destinationEntityId);
        if (!destination) {
          this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
          world.destroyEntity(attacker.id);
          continue;
        }
        const destOwner = destination.getComponent(OwnerComponent);
        if (destOwner && destOwner.nationId === attackerOwner.nationId) {
          this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
          world.destroyEntity(attacker.id);
          continue;
        }
        const wall = destination.getComponent(WallComponent);
        if (wall && wall.hp > 0) {
          const damage = COMBAT_WALL_DPS * sg.soldiers * delta;
          wall.hp = Math.max(0, wall.hp - damage);
        } else {
          const defenderNationId = destOwner?.nationId ?? -1;
          const defenderResource = this._getNationResource(world, defenderNationId);
          if (defenderResource && defenderResource.soldiers > 0) {
            const attackerLoss = COMBAT_SOLDIER_DPS * defenderResource.soldiers * delta;
            const defenderLoss = COMBAT_SOLDIER_DPS * sg.soldiers * delta;
            sg.soldiers -= attackerLoss;
            defenderResource.soldiers -= defenderLoss;
            if (defenderResource.soldiers < 1)
              defenderResource.soldiers = 0;
            if (sg.soldiers < 1 && defenderResource.soldiers <= 0) {
              world.destroyEntity(attacker.id);
              continue;
            }
            if (sg.soldiers < 1) {
              world.destroyEntity(attacker.id);
              continue;
            }
          } else {
            this._occupy(world, attacker.id, destination, sg, attackerOwner);
            world.destroyEntity(attacker.id);
          }
        }
      }
      this._resolveGroupCollisions(world, delta);
    }
    // ─────────────────────────────────────────────────────
    // 占領処理
    // ─────────────────────────────────────────────────────
    _occupy(world, attackerId, destination, sg, attackerOwner) {
      const buildingComp = destination.tryGetComponent(BuildingComponent);
      const isOutpost = buildingComp?.buildingType === "outpost" /* Outpost */;
      const isCastle = !buildingComp && destination.getComponent(WallComponent);
      if (isOutpost) {
        world.destroyEntity(destination.id);
      } else if (isCastle) {
        const destOwner = destination.getComponent(OwnerComponent);
        if (destOwner) {
          this._destroyNation(world, destOwner.nationId);
        }
      }
      this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
    }
    // ─────────────────────────────────────────────────────
    // 国滅亡処理
    // ─────────────────────────────────────────────────────
    _destroyNation(world, loserNationId) {
      const nations = world.query(NationComponent);
      for (const n of nations) {
        const nc = n.getComponent(NationComponent);
        if (nc.nationId === loserNationId) {
          nc.alive = false;
          break;
        }
      }
      const ownedEntities = world.query(OwnerComponent);
      const toDestroy = [];
      for (const e of ownedEntities) {
        if (e.getComponent(OwnerComponent).nationId === loserNationId) {
          toDestroy.push(e.id);
        }
      }
      for (const id of toDestroy) {
        world.destroyEntity(id);
      }
      const soldierGroups = world.query(SoldierGroupComponent, OwnerComponent);
      const groupsToDestroy = [];
      for (const sg of soldierGroups) {
        if (sg.getComponent(OwnerComponent).nationId === loserNationId) {
          groupsToDestroy.push(sg.id);
        }
      }
      for (const id of groupsToDestroy) {
        world.destroyEntity(id);
      }
      console.log(`[CombatSystem] \u56FD\u6EC5\u4EA1: nationId=${loserNationId}`);
    }
    // ─────────────────────────────────────────────────────
    // グループ同士の衝突
    // ─────────────────────────────────────────────────────
    _resolveGroupCollisions(world, delta) {
      const groups = world.query(SoldierGroupComponent, OwnerComponent, PositionComponent);
      const toDestroy = [];
      for (let i = 0; i < groups.length; i++) {
        for (let j = i + 1; j < groups.length; j++) {
          const a = groups[i];
          const b = groups[j];
          if (toDestroy.includes(a.id) || toDestroy.includes(b.id))
            continue;
          const aOwner = a.getComponent(OwnerComponent);
          const bOwner = b.getComponent(OwnerComponent);
          if (aOwner.nationId === bOwner.nationId)
            continue;
          const aPos = a.getComponent(PositionComponent);
          const bPos = b.getComponent(PositionComponent);
          if (aPos.col !== bPos.col || aPos.row !== bPos.row)
            continue;
          const aSg = a.getComponent(SoldierGroupComponent);
          const bSg = b.getComponent(SoldierGroupComponent);
          const aLoss = COMBAT_SOLDIER_DPS * bSg.soldiers * delta;
          const bLoss = COMBAT_SOLDIER_DPS * aSg.soldiers * delta;
          aSg.soldiers -= aLoss;
          bSg.soldiers -= bLoss;
          if (aSg.soldiers < 1)
            toDestroy.push(a.id);
          if (bSg.soldiers < 1)
            toDestroy.push(b.id);
        }
      }
      for (const id of toDestroy) {
        world.destroyEntity(id);
      }
    }
    // ─────────────────────────────────────────────────────
    // ユーティリティ
    // ─────────────────────────────────────────────────────
    _getNationResource(world, nationId) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const n of nations) {
        if (n.getComponent(NationComponent).nationId === nationId) {
          return n.getComponent(ResourceComponent);
        }
      }
      return null;
    }
    _mergeBackSoldiers(world, sg, nationId) {
      const res = this._getNationResource(world, nationId);
      if (res) {
        res.soldiers += Math.floor(sg.soldiers);
      }
    }
  };

  // src/systems/AISystem.ts
  var AI_THINK_INTERVAL = 3;
  var AI_OUTPOST_SOLDIER_THRESHOLD = 40;
  var AI_LEVELUP_GOLD_THRESHOLD = 200;
  var AI_FOOD_LOW_THRESHOLD = 50;
  var AI_SOLDIERS_LOW_THRESHOLD = 20;
  var AISystem = class extends System {
    constructor(buildSystem) {
      super();
      this.priority = SYSTEM_PRIORITY.AI;
      /** nationId → 次に思考するまでの残り時間 */
      this._timers = /* @__PURE__ */ new Map();
      this._buildSystem = buildSystem;
    }
    update(world, delta) {
      const nations = world.query(NationComponent, ResourceComponent);
      for (const nationEntity of nations) {
        const nc = nationEntity.getComponent(NationComponent);
        if (nc.isPlayer || !nc.alive)
          continue;
        const prev = this._timers.get(nc.nationId) ?? 0;
        const next = prev + delta;
        if (next < AI_THINK_INTERVAL) {
          this._timers.set(nc.nationId, next);
          continue;
        }
        this._timers.set(nc.nationId, Math.random() * 1);
        const rc = nationEntity.getComponent(ResourceComponent);
        this._think(world, nc, rc);
      }
    }
    // ──────────────────────────────────────────────
    // メイン思考ルーティン
    // ──────────────────────────────────────────────
    _think(world, nc, rc) {
      if (rc.food < AI_FOOD_LOW_THRESHOLD) {
        if (this._tryBuild(world, nc, rc, "farm" /* Farm */))
          return;
      }
      if (rc.soldiers < AI_SOLDIERS_LOW_THRESHOLD) {
        if (this._tryBuild(world, nc, rc, "barracks" /* Barracks */))
          return;
      }
      if (rc.soldiers >= AI_OUTPOST_SOLDIER_THRESHOLD) {
        if (this._tryBuildOutpost(world, nc, rc))
          return;
      }
      this._updateOutpostTargets(world, nc);
      if (rc.gold >= AI_LEVELUP_GOLD_THRESHOLD) {
        if (this._tryLevelUp(world, nc, rc))
          return;
      }
      const buildOrder = [
        "farm" /* Farm */,
        "shop" /* Shop */,
        "house" /* House */,
        "barracks" /* Barracks */
      ];
      for (const type of buildOrder) {
        if (this._tryBuild(world, nc, rc, type))
          return;
      }
    }
    // ──────────────────────────────────────────────
    // 建築試行（城・拠点周辺の空きタイルを探す）
    // ──────────────────────────────────────────────
    _tryBuild(world, nc, rc, type) {
      const cost = BUILDING_COST[type];
      if (rc.gold < cost)
        return false;
      const tile = this._findBuildableTile(world, nc.nationId, type);
      if (!tile)
        return false;
      const entity = this._buildSystem.build(
        world,
        nc.nationId,
        tile.col,
        tile.row,
        type,
        -1
      );
      if (entity) {
        console.log(`[AISystem] nationId=${nc.nationId} \u5EFA\u7BC9: ${type} @ (${tile.col}, ${tile.row})`);
      }
      return entity !== null;
    }
    // ──────────────────────────────────────────────
    // 拠点建築（敵城に向かう方向に建てる）
    // ──────────────────────────────────────────────
    _tryBuildOutpost(world, nc, rc) {
      if (rc.gold < BUILDING_COST["outpost" /* Outpost */])
        return false;
      const castle = this._getCastle(world, nc.nationId);
      if (!castle)
        return false;
      const castlePos = castle.getComponent(PositionComponent);
      const enemyCastle = this._getNearestEnemyCastle(world, nc.nationId, castlePos);
      if (!enemyCastle)
        return false;
      const enemyPos = enemyCastle.getComponent(PositionComponent);
      const tile = this._findOutpostTile(world, nc.nationId, castlePos, enemyPos);
      if (!tile)
        return false;
      const entity = this._buildSystem.build(
        world,
        nc.nationId,
        tile.col,
        tile.row,
        "outpost" /* Outpost */,
        enemyCastle.id
      );
      if (entity) {
        console.log(`[AISystem] nationId=${nc.nationId} \u62E0\u70B9\u5EFA\u7BC9 @ (${tile.col}, ${tile.row})`);
      }
      return entity !== null;
    }
    // ──────────────────────────────────────────────
    // 拠点のターゲット更新
    // ──────────────────────────────────────────────
    _updateOutpostTargets(world, nc) {
      const outposts = world.query(
        BuildingComponent,
        OwnerComponent,
        TargetComponent,
        PositionComponent
      );
      for (const outpost of outposts) {
        const bc = outpost.getComponent(BuildingComponent);
        if (bc.buildingType !== "outpost" /* Outpost */)
          continue;
        const oc = outpost.getComponent(OwnerComponent);
        if (oc.nationId !== nc.nationId)
          continue;
        const tc = outpost.getComponent(TargetComponent);
        if (tc.targetEntityId !== -1) {
          const dest = world.getEntity(tc.targetEntityId);
          if (dest) {
            const destOwner = dest.tryGetComponent(OwnerComponent);
            if (destOwner && destOwner.nationId !== nc.nationId)
              continue;
          }
        }
        const outpostPos = outpost.getComponent(PositionComponent);
        const target = this._getNearestEnemyBase(world, nc.nationId, outpostPos);
        if (!target)
          continue;
        this._buildSystem.changeTarget(world, outpost.id, nc.nationId, target.id);
        const tPos = target.getComponent(PositionComponent);
        console.log(
          `[AISystem] nationId=${nc.nationId} \u62E0\u70B9(${outpostPos.col},${outpostPos.row}) \u2192 \u30BF\u30FC\u30B2\u30C3\u30C8(${tPos.col},${tPos.row})`
        );
      }
    }
    // ──────────────────────────────────────────────
    // レベルアップ試行
    // ──────────────────────────────────────────────
    _tryLevelUp(world, nc, rc) {
      const buildings = world.query(BuildingComponent, OwnerComponent);
      const priority = [
        "barracks" /* Barracks */,
        "farm" /* Farm */,
        "shop" /* Shop */,
        "house" /* House */
      ];
      for (const targetType of priority) {
        for (const building of buildings) {
          const oc = building.getComponent(OwnerComponent);
          if (oc.nationId !== nc.nationId)
            continue;
          const bc = building.getComponent(BuildingComponent);
          if (bc.buildingType !== targetType)
            continue;
          const lc = building.tryGetComponent(LevelComponent);
          if (!lc)
            continue;
          const cost = LEVELUP_COST[lc.level];
          if (cost === void 0)
            continue;
          if (rc.gold < cost)
            continue;
          const success = this._buildSystem.levelUp(world, building.id, nc.nationId);
          if (success) {
            console.log(
              `[AISystem] nationId=${nc.nationId} \u30EC\u30D9\u30EB\u30A2\u30C3\u30D7: ${targetType} id=${building.id}`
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
    _findBuildableTile(world, nationId, _type) {
      const territories = world.query(TerritoryComponent, PositionComponent);
      const occupied = this._getOccupiedTiles(world);
      const candidates = [];
      for (const t of territories) {
        const tc = t.getComponent(TerritoryComponent);
        if (!tc.isSoleClaimed || tc.soleOwnerId !== nationId)
          continue;
        const pos = t.getComponent(PositionComponent);
        const key = `${pos.col},${pos.row}`;
        if (occupied.has(key))
          continue;
        candidates.push(pos);
      }
      if (candidates.length === 0)
        return null;
      return candidates[Math.floor(Math.random() * candidates.length)] ?? null;
    }
    // ──────────────────────────────────────────────
    // ヘルパー：拠点建築候補タイルを探す（敵方向）
    // ──────────────────────────────────────────────
    _findOutpostTile(world, nationId, from, toward) {
      const territories = world.query(TerritoryComponent, PositionComponent);
      const occupied = this._getOccupiedTiles(world);
      const dx = toward.col - from.col;
      const dy = toward.row - from.row;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist === 0)
        return null;
      const ux = dx / dist;
      const uy = dy / dist;
      let bestTile = null;
      let bestScore = -Infinity;
      for (const t of territories) {
        const tc = t.getComponent(TerritoryComponent);
        if (!tc.isSoleClaimed || tc.soleOwnerId !== nationId)
          continue;
        const pos = t.getComponent(PositionComponent);
        const key = `${pos.col},${pos.row}`;
        if (occupied.has(key))
          continue;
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
    _getCastle(world, nationId) {
      const walls = world.query(WallComponent, OwnerComponent, PositionComponent);
      for (const e of walls) {
        if (e.hasComponent(BuildingComponent))
          continue;
        const oc = e.getComponent(OwnerComponent);
        if (oc.nationId === nationId)
          return e;
      }
      return null;
    }
    // ──────────────────────────────────────────────
    // ヘルパー：最寄りの敵城を取得
    // ──────────────────────────────────────────────
    _getNearestEnemyCastle(world, nationId, from) {
      const walls = world.query(WallComponent, OwnerComponent, PositionComponent);
      let nearest = null;
      let nearestDist = Infinity;
      for (const e of walls) {
        if (e.hasComponent(BuildingComponent))
          continue;
        const oc = e.getComponent(OwnerComponent);
        if (oc.nationId === nationId)
          continue;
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
    _getNearestEnemyBase(world, nationId, from) {
      const candidates = world.query(OwnerComponent, PositionComponent);
      let nearest = null;
      let nearestDist = Infinity;
      for (const e of candidates) {
        const oc = e.getComponent(OwnerComponent);
        if (oc.nationId === nationId)
          continue;
        const isCastle = e.hasComponent(WallComponent) && !e.hasComponent(BuildingComponent);
        const isOutpost = e.hasComponent(BuildingComponent) && e.getComponent(BuildingComponent).buildingType === "outpost" /* Outpost */;
        if (!isCastle && !isOutpost)
          continue;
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
    _getOccupiedTiles(world) {
      const occupied = /* @__PURE__ */ new Set();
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
    _dist(a, b) {
      return Math.sqrt((a.col - b.col) ** 2 + (a.row - b.row) ** 2);
    }
  };

  // src/Game.ts
  var Game = class {
    constructor(canvas) {
      this._lastTime = 0;
      this._rafId = 0;
      this.canvas = canvas;
      const ctx = canvas.getContext("2d");
      if (!ctx)
        throw new Error("Failed to get 2D context");
      this.ctx = ctx;
      this.camera = new Camera();
      this.world = new World();
      this.gameState = new GameStateSystem();
      this.world.addSystem(this.gameState);
      this.world.addSystem(new ScrollSystem(this.camera, canvas));
      this.world.addSystem(new MapGenerationSystem());
      this.world.addSystem(new NationSetupSystem());
      this.world.addSystem(new TerritorySystem());
      this.buildSystem = new BuildSystem();
      this.world.addSystem(this.buildSystem);
      this.world.addSystem(new AISystem(this.buildSystem));
      this.world.addSystem(new ProductionSystem());
      this.world.addSystem(new MovementSystem());
      this.world.addSystem(new TransferSystem());
      this.world.addSystem(new CombatSystem());
      this.world.addSystem(new FoodPenaltySystem());
      this.world.addSystem(new CultureSystem());
      this.renderSystem = new RenderSystem(this.ctx, this.camera, this.canvas);
      this.world.addSystem(this.renderSystem);
      this.uiSystem = new UISystem(
        canvas,
        ctx,
        this.camera,
        this.buildSystem,
        this.renderSystem,
        this.gameState
      );
      this.world.addSystem(this.uiSystem);
      this._resizeCanvas();
      window.addEventListener("resize", () => this._resizeCanvas());
      window.addEventListener("keydown", (e) => {
        if (e.code === "Space") {
          e.preventDefault();
          this.gameState.togglePause();
        }
      });
    }
    start() {
      this.gameState.startGame();
      this._lastTime = performance.now();
      this._rafId = requestAnimationFrame((t) => this._loop(t));
    }
    stop() {
      cancelAnimationFrame(this._rafId);
    }
    _loop(timestamp) {
      const delta = Math.min((timestamp - this._lastTime) / 1e3, 0.1);
      if (delta < 1 / 30) {
        this._rafId = requestAnimationFrame((t) => this._loop(t));
        return;
      }
      this._lastTime = timestamp;
      this.renderSystem.isPaused = this.gameState.isPaused;
      this.world.update(delta, this.gameState.isPaused);
      this._rafId = requestAnimationFrame((t) => this._loop(t));
    }
    _resizeCanvas() {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
      this.camera.viewWidth = window.innerWidth;
      this.camera.viewHeight = window.innerHeight;
    }
  };

  // src/main.ts
  window.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("game-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("#game-canvas not found");
    }
    const game = new Game(canvas);
    game.start();
    window["__game"] = game;
  });
})();
//# sourceMappingURL=bundle.js.map

/** ゲーム全体で共有する定数 */

// ── タイルサイズ ──────────────────────────────────────
export const TILE_SIZE = 48;

// ── マップサイズ ──────────────────────────────────────
export const MAP_COLS = 60;
export const MAP_ROWS = 40;

// ── スクロール ────────────────────────────────────────
export const SCROLL_MARGIN = 60;
export const SCROLL_SPEED = 400;

// ── タイル種別 ────────────────────────────────────────
export enum TileType {
  Plain = "plain",
  Grass = "grass",
  Forest = "forest",
  Mountain = "mountain",
  River = "river",
  Sea = "sea",
}

// ── 建築可能タイル ────────────────────────────────────
export const BUILDABLE_TILE_TYPES = new Set<TileType>([TileType.Plain, TileType.Grass]);

// ── タイル描画色 ──────────────────────────────────────
export const TILE_COLORS: Record<TileType, string> = {
  [TileType.Plain]: "#d4c98a",
  [TileType.Grass]: "#7ec87e",
  [TileType.Forest]: "#2d6a2d",
  [TileType.Mountain]: "#8c7b6e",
  [TileType.River]: "#5a9fd4",
  [TileType.Sea]: "#2a6496",
};

// ── タイルラベル（デバッグ用） ─────────────────────────
export const TILE_LABELS: Record<TileType, string> = {
  [TileType.Plain]: "平",
  [TileType.Grass]: "草",
  [TileType.Forest]: "森",
  [TileType.Mountain]: "山",
  [TileType.River]: "川",
  [TileType.Sea]: "海",
};

// ── 国 ───────────────────────────────────────────────
export const NATION_COUNT = 5;
export const PLAYER_NATION_ID = 0; // プレイヤーは Nation ID=0

export const NATION_COLORS: Record<number, string> = {
  0: "#4a90d9", // プレイヤー：青
  1: "#d94a4a", // AI1：赤
  2: "#d9c44a", // AI2：黄
  3: "#4ad94a", // AI3：緑
  4: "#9b4ad9", // AI4：紫
};

export const NATION_NAMES: Record<number, string> = {
  0: "プレイヤー",
  1: "赤国",
  2: "黄国",
  3: "緑国",
  4: "紫国",
};

// ── 城 ───────────────────────────────────────────────
/** 城同士の最低タイル距離（近すぎる配置を防ぐ） */
export const CASTLE_MIN_DISTANCE = 12;

// ── 初期パラメータ（全国均一） ────────────────────────
export const INITIAL_GOLD = 500;
export const INITIAL_FOOD = 200;
export const INITIAL_POPULATION = 100;
export const INITIAL_SOLDIERS = 30;
export const INITIAL_WALL_HP = 200;
export const INITIAL_CASTLE_SOLDIERS = 30;

// ── 建築範囲 ──────────────────────────────────────────
export const CASTLE_BUILD_RANGE = 8; // 城からの建築可能範囲
export const OUTPOST_BUILD_RANGE = 4; // 拠点からの建築可能範囲

// ── 領土表示 ──────────────────────────────────────────
/** 支配タイルの塗りつぶし透明度 */
export const TERRITORY_ALPHA = 0.25;

/** 2カ国が重複する領土の色 */
export const TERRITORY_NEUTRAL_COLOR = "rgba(255,255,255,0)"; // 完全透明（無色）

/** 建築可能範囲ハイライトの透明度 */
export const BUILD_HIGHLIGHT_ALPHA = 0.45;

// ── 建物種別 ──────────────────────────────────────────
export enum BuildingType {
  Farm = "farm", // 畑
  Shop = "shop", // 商店
  Barracks = "barracks", // 兵舎
  House = "house", // 住居
  Outpost = "outpost", // 拠点
}

// ── 建物アイコン ──────────────────────────────────────
export const BUILDING_ICONS: Record<BuildingType, string> = {
  [BuildingType.Farm]: "🌾",
  [BuildingType.Shop]: "🏪",
  [BuildingType.Barracks]: "⚔️",
  [BuildingType.House]: "🏠",
  [BuildingType.Outpost]: "🗼",
};

// ── 建物の表示名 ──────────────────────────────────────
export const BUILDING_NAMES: Record<BuildingType, string> = {
  [BuildingType.Farm]: "畑",
  [BuildingType.Shop]: "商店",
  [BuildingType.Barracks]: "兵舎",
  [BuildingType.House]: "住居",
  [BuildingType.Outpost]: "拠点",
};

// ── 建築コスト（軍資金） ──────────────────────────────
export const BUILDING_COST: Record<BuildingType, number> = {
  [BuildingType.Farm]: 50,
  [BuildingType.Shop]: 80,
  [BuildingType.Barracks]: 100,
  [BuildingType.House]: 60,
  [BuildingType.Outpost]: 150,
};

// ── レベルアップコスト（軍資金）レベルごと ────────────
// LEVELUP_COST[currentLevel] = 次レベルへのコスト
export const LEVELUP_COST: Record<number, number> = {
  1: 80,
  2: 150,
  3: 250,
  4: 400,
};

// ── 拠点の建築範囲ルール ──────────────────────────────
export const OUTPOST_REACH_MIN = 8; // 最低タイル距離
export const OUTPOST_REACH_MAX = 9; // 最大タイル距離（到達範囲）
export const OUTPOST_EXCLUSION = 7; // 禁止範囲（これ以内は建築不可）

// ── 食料消費 ──────────────────────────────────────────
/** 兵士1人あたりの食料消費（毎秒） */
export const FOOD_CONSUMPTION_PER_SOLDIER = 0.02;
/** 人口1人あたりの食料消費（毎秒） */
export const FOOD_CONSUMPTION_PER_POPULATION = 0.005;

// ── 食料不足ペナルティ ────────────────────────────────
/** 食料不足時に兵士が減少する間隔（秒） */
export const FOOD_PENALTY_SOLDIER_INTERVAL = 5;
/** 食料不足時に1回で減少する兵士数 */
export const FOOD_PENALTY_SOLDIER_AMOUNT = 2;
/** 食料不足時に人口が減少する間隔（秒） */
export const FOOD_PENALTY_POPULATION_INTERVAL = 10;
/** 食料不足時に1回で減少する人口 */
export const FOOD_PENALTY_POPULATION_AMOUNT = 5;

// ── 文化レベル閾値 ────────────────────────────────────
/** 人口 → 将軍/内政官数の閾値テーブル */
export const POPULATION_TO_OFFICIALS: Array<{
  population: number;
  generals: number;
  officials: number;
}> = [
  { population: 0, generals: 1, officials: 1 },
  { population: 100, generals: 1, officials: 1 },
  { population: 300, generals: 2, officials: 2 },
  { population: 600, generals: 3, officials: 3 },
  { population: 1000, generals: 4, officials: 4 },
];

/** 文化レベル → 施設最大レベル */
export const CULTURE_TO_MAX_BUILDING_LEVEL: Array<{
  cultureLevel: number;
  maxBuildingLevel: number;
}> = [
  { cultureLevel: 2, maxBuildingLevel: 2 },
  { cultureLevel: 4, maxBuildingLevel: 3 },
  { cultureLevel: 6, maxBuildingLevel: 4 },
  { cultureLevel: 8, maxBuildingLevel: 5 },
];

// ─── Phase 6: 兵士・戦闘 ──────────────────────────────
/** 兵士グループの移動速度（タイル/秒） */
export const SOLDIER_MOVE_SPEED = 2.0;
/** 移動中の兵士漸減速度（兵士/秒） */
export const SOLDIER_ATTRITION_RATE = 0.5;
/** TransferSystem が派遣を試みる間隔（秒） */
export const TRANSFER_INTERVAL = 5.0;
/** 派遣する兵士数の割合 */
export const TRANSFER_RATIO = 0.5;
/** 派遣最低兵士数（これ未満なら派遣しない） */
export const TRANSFER_MIN_SOLDIERS = 10;
/** 戦闘：城壁への攻撃力（兵士1人あたり/秒） */
export const COMBAT_WALL_DPS = 5.0;
/** 戦闘：兵士同士の損耗率（兵士1人あたり/秒） */
export const COMBAT_SOLDIER_DPS = 1.0;
/** 到達判定距離（タイル） */
export const ARRIVAL_THRESHOLD = 0.5;

// ── System 優先度 ─────────────────────────────────────
export const SYSTEM_PRIORITY = {
  GAME_STATE: 0,
  SCROLL: 10,
  MAP_GENERATION: 20,
  NATION_SETUP: 30,
  TERRITORY: 40,
  BUILD: 50, // ★追加
  AI: 55, // ← 追加
  PRODUCTION: 60, // ★追加
  MOVEMENT: 65,
  TRANSFER: 70, // ★追加
  COMBAT: 75,
  FOOD_PENALTY: 80, // ★追加
  CULTURE: 90, // ★追加
  RENDER: 100,
  UI: 110, // ★追加
} as const;

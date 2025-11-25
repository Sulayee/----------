// config.js

// 地圖尺寸
export const COLUMNS = 15;  // 每列幾格
export const ROWS = 9;     // 幾列
export const TOTAL_TILES = COLUMNS * ROWS;


// 格子與玩家尺寸（依照畫面設計）
export const TILE_SIZE = 50;   // 每格間距
export const PLAYER_SIZE = 50;  // 玩家圖示大小

// 地圖元素數量限制
export const OBSTACLE_COUNT = 36;   // 障礙物數量
export const MONSTER_COUNT = 18;   // 怪物數量
export const TREASURE_COUNT = 9;   // 寶藏數量

// 玩家基礎設定
export const PLAYER_CONFIG = {
    MAX_HP: 3,
};

// 怪物設定
export const MONSTER_HP = 3;
export const MONSTER_VALUE_RANGE = [1, 12];


import { handleTileEvent, updateInventoryUI, handleWinEvent } from './events.js';
import { isReachableBFS } from './BFS.js';
import { tileImages } from './tileImages.js';
import { isAdjacentById } from './events.js';
import { gameState } from './gamestate.js';
import {
    TOTAL_TILES,
    OBSTACLE_COUNT,
    MONSTER_COUNT,
    TREASURE_COUNT,
    MONSTER_HP,
    MONSTER_VALUE_RANGE,
    TILE_SIZE,
    PLAYER_SIZE,
    COLUMNS,
    ROWS,
} from './config.js';

const mapElement = document.getElementById('map');
const startDialog = document.getElementById('start-dialog');
const startButton = document.getElementById('start-btn');

// 起點與終點 ID
const START_ID = 0;
const TARGET_ID = TOTAL_TILES - 1;

// ✅ 地圖生成函式（先保證通路，再放障礙物）
function generateRandomMap() {
    mapElement.innerHTML = '';
    const mapData = Array.from({ length: TOTAL_TILES }, (_, i) => ({
        id: i,
        type: 'normal',
        x: 0,
        y: 0
    }));

    function getAdjacentIds(id, gridWidth) {
        const neighbors = [];
        const row = Math.floor(id / gridWidth);
        const col = id % gridWidth;
        const rows = TOTAL_TILES / gridWidth;

        if (row > 0) neighbors.push(id - gridWidth);
        if (row < rows - 1) neighbors.push(id + gridWidth);
        if (col > 0) neighbors.push(id - 1);
        if (col < gridWidth - 1) neighbors.push(id + 1);

        return neighbors;
    }

    function generatePath(startId, endId, gridWidth) {
        const path = [startId];
        let current = startId;
        const visited = new Set([startId]);

        while (current !== endId) {
            const neighbors = getAdjacentIds(current, gridWidth)
                .filter(id => !visited.has(id));

            if (neighbors.length === 0) break;

            neighbors.sort((a, b) => {
                const distA = Math.abs((a % gridWidth) - (endId % gridWidth)) + Math.abs(Math.floor(a / gridWidth) - Math.floor(endId / gridWidth));
                const distB = Math.abs((b % gridWidth) - (endId % gridWidth)) + Math.abs(Math.floor(b / gridWidth) - Math.floor(endId / gridWidth));
                return distA - distB + (Math.random() - 0.5);
            });

            const next = neighbors[0];
            path.push(next);
            visited.add(next);
            current = next;
        }

        return path;
    }

    // 1️⃣ 生成主路
    const safePath = generatePath(START_ID, TARGET_ID, COLUMNS);

    // 2️⃣ 隨機生成岔路
    const branchCount = Math.floor(safePath.length * 0.1); // 岔路起點數量（可調）
    for (let i = 0; i < branchCount; i++) {
        const branchStart = safePath[Math.floor(Math.random() * (safePath.length - 2)) + 1]; // 避開起終點
        let branchLength = Math.floor(Math.random() * 3) + 5; // 岔路長度 2~4
        let current = branchStart;

        while (branchLength > 0) {
            const neighbors = getAdjacentIds(current, COLUMNS)
                .filter(id => !safePath.includes(id)); // 不走回主路

            if (neighbors.length === 0) break;

            const next = neighbors[Math.floor(Math.random() * neighbors.length)];
            safePath.push(next); // 把岔路也加入可通行區
            current = next;
            branchLength--;
        }
    }

    // 3️⃣ 標記起點與終點
    mapData[START_ID].type = 'start';
    mapData[TARGET_ID].type = 'end';

    // 4️⃣ 放障礙物（不覆蓋主路與岔路）
    const obstacleCandidates = mapData.filter(tile => !safePath.includes(tile.id) && tile.type === 'normal');
    for (let i = 0; i < OBSTACLE_COUNT && obstacleCandidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * obstacleCandidates.length);
        obstacleCandidates[idx].type = 'obstacle';
        obstacleCandidates.splice(idx, 1);
    }

    // 5️⃣ 放怪物
    const monsterCandidates = mapData.filter(tile => tile.type === 'normal');
    for (let i = 0; i < MONSTER_COUNT && monsterCandidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * monsterCandidates.length);
        const tile = monsterCandidates[idx];
        tile.type = 'monster';
        tile.monster = {
            hp: MONSTER_HP,
            value: Math.floor(Math.random() * (MONSTER_VALUE_RANGE[1] - MONSTER_VALUE_RANGE[0] + 1)) + MONSTER_VALUE_RANGE[0],
            content: '你遇到怪物',
            element: document.createElement('div'),
        };
        monsterCandidates.splice(idx, 1);
    }

    // 6️⃣ 放寶箱
    const treasureCandidates = mapData.filter(tile => tile.type === 'normal');
    for (let i = 0; i < TREASURE_COUNT && treasureCandidates.length > 0; i++) {
        const idx = Math.floor(Math.random() * treasureCandidates.length);
        treasureCandidates[idx].type = 'treasure';
        treasureCandidates.splice(idx, 1);
    }

    // 7️⃣ 設定座標（沿用你的 mymap）
    // const mymap = [
    //     { x: 80, y: 80 }, { x: 180, y: 80 }, { x: 280, y: 80 }, { x: 380, y: 80 },
    //     { x: 480, y: 80 }, { x: 580, y: 80 }, { x: 680, y: 80 }, { x: 780, y: 80 },
    //     { x: 80, y: 180 }, { x: 180, y: 180 }, { x: 280, y: 180 }, { x: 380, y: 180 },
    //     { x: 480, y: 180 }, { x: 580, y: 180 }, { x: 680, y: 180 }, { x: 780, y: 180 },
    //     { x: 80, y: 280 }, { x: 180, y: 280 }, { x: 280, y: 280 }, { x: 380, y: 280 },
    //     { x: 480, y: 280 }, { x: 580, y: 280 }, { x: 680, y: 280 }, { x: 780, y: 280 },
    //     { x: 80, y: 380 }, { x: 180, y: 380 }, { x: 280, y: 380 }, { x: 380, y: 380 },
    //     { x: 480, y: 380 }, { x: 580, y: 380 }, { x: 680, y: 380 }, { x: 780, y: 380 },
    //     { x: 80, y: 480 }, { x: 180, y: 480 }, { x: 280, y: 480 }, { x: 380, y: 480 },
    //     { x: 480, y: 480 }, { x: 580, y: 480 }, { x: 680, y: 480 }, { x: 780, y: 480 }
    // ];

    // for (let i = 0; i < mymap.length; i++) {
    //     if (mapData[i]) {
    //         mapData[i].x = mymap[i].x;
    //         mapData[i].y = mymap[i].y;
    //     }
    // }

    // 7️⃣ 根據 ID 和 COLUMNS 直接計算座標
    for (let i = 0; i < mapData.length; i++) {
        const tile = mapData[i];
        const row = Math.floor(i / COLUMNS);
        const col = i % COLUMNS;
        tile.x = col * TILE_SIZE + 80; // 80 是左邊的邊界
        tile.y = row * TILE_SIZE + 80; // 80 是上方的邊界
    }

    // 8️⃣ 建立 DOM 元素並綁定事件
    for (const tile of mapData) {
        const el = document.createElement('div');
        el.classList.add('tile', tile.type);
        el.style.position = 'absolute';
        el.style.left = `${tile.x}px`;
        el.style.top = `${tile.y}px`;
        el.style.width = `${TILE_SIZE}px`;
        el.style.height = `${TILE_SIZE}px`;
        el.style.backgroundImage = `url(${tileImages[tile.type] || ''})`;
        el.style.backgroundSize = 'cover';

        tile.element = el;
        mapElement.appendChild(el);
    }

    return mapData;
}

// ✅ 自動重試直到地圖可通關（BFS）
function generateValidMap() {
    let map;
    do {
        map = generateRandomMap();
    } while (!isReachableBFS(START_ID, TARGET_ID, map));
    return map;
}

// 顯示血量
function updateHud() {
    const hpDisplay = document.getElementById('hp-display');
    if (hpDisplay) {
        hpDisplay.textContent = `${gameState.playerHp} / ${gameState.playerMaxHp}`;
    }
}

// ✅ 迷霧效果函式：顯示玩家周圍 3x3 的格子
function updateFogOfWar() {
    const playerPositionId = gameState.playerPosition;
    const playerRow = Math.floor(playerPositionId / COLUMNS);
    const playerCol = playerPositionId % COLUMNS;

    // 隱藏所有地圖格子
    gameState.map.forEach(tile => {
        tile.element.classList.add('hidden-tile');
    });

    // 顯示玩家周圍的 3x3 區域
    for (let row = playerRow - 1; row <= playerRow + 1; row++) {
        for (let col = playerCol - 1; col <= playerCol + 1; col++) {
            // 檢查是否在有效的地圖範圍內
            if (row >= 0 && row < ROWS && col >= 0 && col < COLUMNS) {
                const tileId = row * COLUMNS + col;
                if (gameState.map[tileId] && gameState.map[tileId].element) {
                    gameState.map[tileId].element.classList.remove('hidden-tile');
                }
            }
        }
    }
}

// ✅ 初始化遊戲狀態
const gameContainer = document.getElementById('game-container');
const player = document.getElementById('player');
gameState.playerPosition = 0;

function resetGame() {
    // 1. 重置玩家狀態
    gameState.playerHp = 5; // 回到初始值
    gameState.playerMaxHp = 5; // 回到初始值
    gameState.playerPosition = 0;
    gameState.clearedEvents = [];
    gameState.inventory = []; // 修改：清空道具欄
    gameState.diceBoost = 0;  // 修改：清除骰子加成


    // 2. 生成新地圖
    gameState.map = generateValidMap();

    // 3. 更新玩家位置
    const startTile = gameState.map[0];
    const tx = startTile.x + TILE_SIZE / 2 - PLAYER_SIZE / 2;
    const ty = startTile.y + TILE_SIZE / 2 - PLAYER_SIZE / 2;
    player.style.transform = `translate(${tx}px, ${ty}px)`;


    // 4. 更新HUD
    updateHud();
    updateInventoryUI(); // 更新道具欄 UI
    updateFogOfWar(); // 遊戲開始時顯示初始迷霧區域

    console.log('--- 遊戲已重置 ---');
}

document.addEventListener('DOMContentLoaded', () => {
    // 💡 頁面載入後，先顯示開始介面
    startDialog.showModal();

    // 💡 監聽開始按鈕的點擊事件
    startButton.addEventListener('click', () => {
        startDialog.close(); // 關閉開始視窗
        resetGame(); // 呼叫原本的重置函式來啟動遊戲
    });
});

// // ✅ 初始玩家位置（移動到起點）
// const startTile = gameState.map[START_ID];
// player.style.transform = `translate(${startTile.x}px, ${startTile.y}px)`;

// ✅ 點擊事件：移動玩家並觸發事件
gameContainer.addEventListener('click', event => {
    const mouseX = event.clientX - gameContainer.offsetLeft;
    const mouseY = event.clientY - gameContainer.offsetTop;

    const target = gameState.map.find(tile =>
        mouseX >= tile.x &&
        mouseX <= tile.x + TILE_SIZE &&
        mouseY >= tile.y &&
        mouseY <= tile.y + TILE_SIZE
    );

    if (!target) return;

    const current = gameState.map[gameState.playerPosition];

    if (!isAdjacentById(current.id, target.id, COLUMNS)) {
        alert("只能往上下左右相鄰一格移動");
        return;
    }

    const canMove = handleTileEvent(target);
    if (!canMove) return;

    const tx = target.x + TILE_SIZE / 2 - PLAYER_SIZE / 2;
    const ty = target.y + TILE_SIZE / 2 - PLAYER_SIZE / 2;
    player.style.transform = `translate(${tx}px, ${ty}px)`;

    gameState.playerPosition = target.id;

    updateFogOfWar(); // 玩家移動後更新迷霧


    // 檢查是否到達終點
    if (gameState.playerPosition === TARGET_ID) {
        handleWinEvent(); // 呼叫勝利事件函式
    }
});

window.updateHud = updateHud;
window.resetGame = resetGame; // 將 resetGame 函式暴露到 window，以便 events.js 呼叫
// updateHud();

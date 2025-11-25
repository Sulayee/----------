import { COLUMNS } from './config.js';

export function isReachableBFS(startId, targetId, mapTiles) {
    const visited = new Set();
    const queue = [startId];

    while (queue.length > 0) {
        const current = queue.shift();
        if (current === targetId) return true;
        visited.add(current);

        const neighbors = [
            current - COLUMNS, // 上
            current + COLUMNS, // 下
            current - 1,       // 左
            current + 1        // 右
        ];

        for (const nId of neighbors) {
            // 邊界判斷
            if (nId < 0 || nId >= mapTiles.length || visited.has(nId)) continue;

            // 水平移動不能跨列
            const sameRow = Math.floor(current / COLUMNS) === Math.floor(nId / COLUMNS);
            const isHorizontal = nId === current - 1 || nId === current + 1;
            if (isHorizontal && !sameRow) continue;

            // 障礙物不能通過
            const tile = mapTiles[nId];
            if (tile.type === 'obstacle') continue;

            queue.push(nId);
            visited.add(nId);
        }
    }

    return false;
}
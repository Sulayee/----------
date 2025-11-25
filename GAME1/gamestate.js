// 遊戲狀態
export const gameState = {
  // 分開當前與最大 HP，之後可用道具提升上限
  playerPosition: 0,
  playerHp: 5,
  playerMaxHp: 5,
  clearedEvents: [],
  map: null,
  inventory: [], // 新增：道具欄
  diceBoost: 0,  // 新增：骰子加成數值
};

export function setPlayerHp(nextHp) {
  // 使用 Math.max(0, ...) 確保生命值不會小於0。
  // 使用 Math.min(nextHp, gameState.playerMaxHp) 確保生命值不會超過最大值。
  gameState.playerHp = Math.max(0, Math.min(nextHp, gameState.playerMaxHp));
  const hudUpdater = window.updateHud;
  if (typeof hudUpdater === 'function') hudUpdater();
}
// 改變玩家的生命值。
export function changePlayerHp(delta) {
  setPlayerHp(gameState.playerHp + delta);
}

export function setPlayerMaxHp(newMax) {
  // 使用 Math.max(1, ...) 確保最大生命值至少為1。
  gameState.playerMaxHp = Math.max(1, newMax);
  // 如果當前生命值超過新的最大值，將其調整為新的最大值，以避免生命值溢出。
  if (gameState.playerHp > gameState.playerMaxHp) {
    gameState.playerHp = gameState.playerMaxHp;
  }
}
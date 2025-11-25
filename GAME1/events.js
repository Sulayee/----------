// events.js
import { gameState, setPlayerHp, changePlayerHp, setPlayerMaxHp } from './gamestate.js';
import { tileImages } from './tileImages.js'

const player = document.getElementById('player');
const battleDialog = document.getElementById('battle-dialog'); // 取得 dialog 元素
const monsterNameEl = document.getElementById('monster-name');
const monsterHpEl = document.getElementById('monster-hp');
const monsterDefenseEl = document.getElementById('monster-defense');
const battleLogEl = document.getElementById('battle-log');
const attackBtn = document.getElementById('attack-btn');
const runBtn = document.getElementById('run-btn');
// 取得戰鬥道具欄元素
const battleInventoryDisplay = document.getElementById('battle-inventory-display');

/**
 * 根據 tile.type 決定是否可通過，並執行對應事件
 * @param {{id:number, type:string, x:number, y:number, element:HTMLElement}} tile
 * @returns {boolean} 是否可以移動到這個格子
 */
export function handleTileEvent(tile) {
  switch (tile.type) {
    case 'obstacle':
      showBlockedFeedback();
      return false;

    case 'monster':
      // 檢查是否為已擊敗的怪物，若已擊敗，則可以通過
      if (gameState.clearedEvents.includes(tile.id)) {
        return true;
      }
      startBattle(tile);
      return false;

    case 'treasure':
      collectTreasure(tile);
      return true;

    case 'defeated':
      return true; // 已打敗的怪物，可以直接通過

    default:
      // normal、start、end
      return true;
  }
}

/** 顯示無法通過的反饋 */
export function showBlockedFeedback() {
  alert('前方有障礙物，無法通過！');
  player.classList.add('shake');
  setTimeout(() => player.classList.remove('shake'), 300);
}

function updateHpDisplay() {
  const hpDisplay = document.getElementById('hp-display');
  if (hpDisplay) {
    hpDisplay.textContent = `HP：${gameState.playerHp} / ${gameState.playerMaxHp}`;
  }
}


/** 觸發戰鬥流程 */
export function startBattle(tile) {
  if (!tile || !tile.element) {
    console.warn('⚠️ tile 或 tile.element 未定義，跳過戰鬥流程');
    return false;
  }

  const monster = {
    name: '哥布林',
    hp: 3,
    defense: Math.floor(Math.random() * 5) + 8, // 8~12
  };

  // 顯示戰鬥介面並設定初始值
  battleDialog.showModal();
  monsterNameEl.textContent = monster.name;
  monsterHpEl.textContent = monster.hp;
  monsterDefenseEl.textContent = monster.defense;
  battleLogEl.textContent = '戰鬥開始！';
  updateBattleInventoryUI(tile);

  // 避免重複綁定事件
  attackBtn.onclick = null;
  runBtn.onclick = null;

  attackBtn.onclick = () => {
    const diceRolls = [
      Math.ceil(Math.random() * 6),
      Math.ceil(Math.random() * 6),
      Math.ceil(Math.random() * 6),
    ];
    const total = diceRolls.reduce((a, b) => a + b, 0) + gameState.diceBoost;
    const diff = total - monster.defense;

    let message = `你骰出 ${diceRolls.join(', ')}（總和 ${total}）\n`;
    if (gameState.diceBoost > 0) {
      message = `你骰出 ${diceRolls.join(', ')} (使用道具+${gameState.diceBoost})，總和為 ${total}\n`;
      gameState.diceBoost = 0; // 加成只作用一次，用完就清除
    }

    let damage = 0;
    if (diff >= 4) {
      damage = 3;
      message += `造成 3 點傷害！`;
    } else if (diff >= 2) {
      damage = 2;
      message += `造成 2 點傷害！`;
    } else if (diff >= 0) {
      damage = 1;
      message += `造成 1 點傷害！`;
    } else {
      message += `未能突破防禦，怪物反擊！`;
      gameState.playerHp -= 1;
    }

    monster.hp -= damage;
    monsterHpEl.textContent = monster.hp; // 即時更新怪物血量
    battleLogEl.textContent = message;
    // alert(message);
    updateHpDisplay();// 更新血量顯示

    if (monster.hp <= 0) {
      battleLogEl.textContent += `\n你打敗了 ${monster.name}！`;
      setTimeout(() => endBattle(tile, true), 300);
    } else if (gameState.playerHp <= 0) {
      battleLogEl.textContent += `\n你被打敗了！遊戲結束`;
      setTimeout(() => {
        endBattle(tile, false);
        if (window.resetGame) {
          window.resetGame();
        }
      }, 1500);
    }
  };


  document.getElementById('run-btn').onclick = () => {
    battleLogEl.textContent = '你逃跑了！';
    setTimeout(() => endBattle(tile), 1000);
  };
};

export function endBattle(tile, isVictorious) {
  if (isVictorious) {
    // 將 tile 的 type 屬性改為 'defeated'
    tile.type = 'defeated';
    if (tile.element) {
      tile.element.style.backgroundImage = `url(${tileImages.defeated})`;
      tile.element.classList.add('defeated');
    } else {
      console.warn('⚠️ 無法找到 tile.element，圖片無法更新');
    }
    gameState.clearedEvents.push(tile.id);
  }
  battleDialog.close(); // 關閉 dialog 介面

}

// 新增：一個專門用於戰鬥介面的道具欄更新函式
function updateBattleInventoryUI() {
  battleInventoryDisplay.innerHTML = ''; // 清空現有道具

  gameState.inventory.forEach((item, index) => {
    const itemEl = document.createElement('button');
    itemEl.type = 'button';
    itemEl.classList.add('inventory-item');
    itemEl.style.backgroundImage = `url(${tileImages[item]})`;
    itemEl.title = `點擊使用 ${item}`; // 滑鼠懸浮提示

    itemEl.addEventListener('click', () => {
      // 使用道具的邏輯
      useItem(item, index);

      // 使用後，檢查怪物是否還活著，如果戰鬥還在進行中，則更新 UI
      if (battleDialog.open) {
        // 這裡需要重新渲染道具欄，因為道具數量可能改變
        updateBattleInventoryUI();
      }
    });

    battleInventoryDisplay.appendChild(itemEl);
  });
}

/** 撿寶箱並執行事件 */
export function collectTreasure(tile) {
  // 檢查寶箱是否已經被開啟過
  if (gameState.clearedEvents.includes(tile.id)) {
    console.log('這個寶箱已經被開啟過了。');
    return; // 如果已經開啟過，則直接退出
  }
  console.log('撿到寶箱，觸發道具事件', tile);

  // 將 tile 的 type 屬性改為 'cleared'
  tile.type = 'cleared';
  if (tile.element) {
    // 新增了一個寶箱開啟後的圖片
    tile.element.style.backgroundImage = `url(${tileImages.cleared})`;
    tile.element.classList.add('cleared');
  } else {
    console.warn('⚠️ 無法找到 tile.element，圖片無法更新');
  }
  // 將這個寶箱的 ID 加入已清除事件清單，以確保它不會再次被觸發
  gameState.clearedEvents.push(tile.id);

  // --- 新增：增加道具的邏輯 ---
  const itemTypes = ['MAXHP', 'heal', 'diceboost'];
  const itemNames = {
    'MAXHP': '生命上限+1',
    'heal': '恢復2點生命',
    'diceboost': '下次攻擊骰子+3'
  };
  const randomItem = itemTypes[Math.floor(Math.random() * itemTypes.length)];

  gameState.inventory.push(randomItem); // 將道具加入道具欄
  alert(`你找到了一個寶箱，獲得了【${itemNames[randomItem]}】！`);
  updateInventoryUI(); // 更新道具欄 UI
}

/** 新增：更新道具欄 UI 的函式 */
export function updateInventoryUI() {
  const inventoryDisplay = document.getElementById('inventory-display');
  inventoryDisplay.innerHTML = ''; // 清空現有道具

  gameState.inventory.forEach((item, index) => {
    const itemEl = document.createElement('button');
    itemEl.type = 'button';
    itemEl.classList.add('inventory-item');
    itemEl.style.backgroundImage = `url(${tileImages[item]})`;
    itemEl.title = `點擊使用 ${item}`; // 滑鼠懸浮提示

    itemEl.addEventListener('click', () => {
      useItem(item, index);
    });

    inventoryDisplay.appendChild(itemEl);
  });
}

/** 新增：使用道具的函式 */
function useItem(itemType, index) {
  console.log(`使用道具: ${itemType} at index ${index}`);

  switch (itemType) {
    case 'MAXHP':
      setPlayerMaxHp(gameState.playerMaxHp + 1);
      setPlayerHp(gameState.playerMaxHp); // 同時補滿血
      alert('你的生命上限提高了，並且完全恢復了！');
      break;
    case 'heal':
      if (gameState.playerHp >= gameState.playerMaxHp) {
        alert('你的生命值已滿，不需要治療！');
        return; // 生命已滿，不消耗道具
      }
      changePlayerHp(2);
      alert('你恢復了 2 點生命！');
      break;
    case 'diceboost':
      gameState.diceBoost = 3; // 直接增加 gameState 中的 diceBoost 值
      alert('你的鬥志高昂，下次攻擊的骰子總和將會 +3！');
      break;
  }

  // 從道具欄移除已使用的道具
  gameState.inventory.splice(index, 1);

  // 重新渲染道具欄和更新血量顯示
  updateInventoryUI();
  updateHpDisplay();
}

/** 判斷兩個 tile ID 是否相鄰（上下左右） */
export function isAdjacentById(id1, id2, gridWidth) {
  const x1 = id1 % gridWidth;
  const y1 = Math.floor(id1 / gridWidth);
  const x2 = id2 % gridWidth;
  const y2 = Math.floor(id2 / gridWidth);

  return Math.abs(x1 - x2) + Math.abs(y1 - y2) === 1;
}

/** 處理勝利事件 */
export function handleWinEvent() {
  const winDialog = document.getElementById('win-dialog');
  const winImage = winDialog.querySelector('.win-image');
  const contentWrapper = winDialog.querySelector('.content-wrapper');
  const restartBtn = winDialog.querySelector('#restart-btn');

  // 顯示彈窗
  winDialog.showModal();

  // 每次彈窗出現時，確保圖片顯示，文字/按鈕隱藏
  winImage.classList.remove('hide');
  contentWrapper.classList.remove('show');

  // 監聽圖片的點擊事件，並確保只執行一次
  winImage.addEventListener('click', () => {
    // 圖片淡出
    winImage.classList.add('hide');

    // 文字和按鈕容器淡入顯示
    contentWrapper.classList.add('show');
  }, { once: true });

  // 綁定重新開始按鈕的點擊事件
  restartBtn.addEventListener('click', () => {
    winDialog.close();

    // 重置彈窗內部元素的狀態，為下一次勝利做準備
    winImage.classList.remove('hide'); // 圖片再次可見
    contentWrapper.classList.remove('show'); // 文字和按鈕再次隱藏

    if (window.resetGame) {
      window.resetGame();
    }
  });
}
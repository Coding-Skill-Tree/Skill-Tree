// 側邊欄的激勵標語：共五組，每次登入換一句，同一次登入期間（含重新整理）維持不變。
export const QUOTES = [
  "今天學一點，明天的你會更強！",
  "看不懂的錯誤訊息不是卡關，是系統在告訴你下一步往哪走。",
  "遇到Bug不是失敗，是更靠近答案的線索。",
  "慢慢來也沒關係，持續前進就會看見成長。",
  "把大目標拆成小任務，一個一個完成它。",
];

const CURRENT_KEY = "st-login-quote"; // sessionStorage：這次登入顯示哪一句
const LAST_KEY = "st-last-quote"; // localStorage：上一次登入顯示哪一句，下次避免重複

// 從「不是上一句」的句子裡隨機挑一句；random 預設 Math.random，測試時可注入
export function pickNextIndex(count, lastIndex, random = Math.random) {
  if (count <= 1) return 0;
  const hasLast = Number.isInteger(lastIndex) && lastIndex >= 0 && lastIndex < count;
  const choices = hasLast ? count - 1 : count;
  const pick = Math.min(Math.floor(random() * choices), choices - 1);
  return hasLast && pick >= lastIndex ? pick + 1 : pick;
}

function readIndex(storage, key) {
  try {
    const value = Number(storage?.getItem(key));
    return storage?.getItem(key) !== null && Number.isInteger(value) ? value : null;
  } catch {
    return null; // 瀏覽器禁用儲存空間時退回每次載入重選
  }
}

function writeIndex(storage, key, value) {
  try {
    storage?.setItem(key, String(value));
  } catch {
    // 寫入失敗就算了，只是下次可能重複同一句
  }
}

// 取得這次登入要顯示的標語；storage 與 random 預設用瀏覽器的，測試時可注入
export function getLoginQuote({
  sessionStore = globalThis.sessionStorage,
  localStore = globalThis.localStorage,
  random = Math.random,
} = {}) {
  const current = readIndex(sessionStore, CURRENT_KEY);
  if (current !== null && current >= 0 && current < QUOTES.length) return QUOTES[current];

  const next = pickNextIndex(QUOTES.length, readIndex(localStore, LAST_KEY), random);
  writeIndex(sessionStore, CURRENT_KEY, next);
  writeIndex(localStore, LAST_KEY, next);
  return QUOTES[next];
}

// 登入或登出時呼叫：清掉這次登入的標語，下次顯示時重新挑一句
export function resetLoginQuote(sessionStore = globalThis.sessionStorage) {
  try {
    sessionStore?.removeItem(CURRENT_KEY);
  } catch {
    // 儲存空間不可用時沒有東西要清
  }
}

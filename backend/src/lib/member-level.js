import { levelConfig } from '../../../shared/levelConfig.js';

const DECIMAL_INTEGER = /^(0|[1-9][0-9]*)$/u;

/** Calculate the persisted member level using the same XP thresholds as the UI. */
export function getMemberLevel(totalXp) {
  if (typeof totalXp !== 'string' && !Number.isSafeInteger(totalXp)) {
    throw new TypeError('Member XP must be a non-negative integer.');
  }
  const normalized = String(totalXp);
  if (!DECIMAL_INTEGER.test(normalized)) {
    throw new TypeError('Member XP must be a non-negative integer.');
  }

  const xp = BigInt(normalized);
  let currentLevel = levelConfig[0];
  for (const level of levelConfig) {
    if (xp < BigInt(level.minXp)) break;
    currentLevel = level;
  }
  return currentLevel.level;
}

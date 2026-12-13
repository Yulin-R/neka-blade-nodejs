// 收藏进度与解锁、武器种类概率和品质抽取；未带出奖励不提前解锁。
import { WEAPONS } from './weapons-index.js';
import { rounded } from '../core/core-math.js';
import { QUALITIES } from './weapon-qualities.js';
export const collectionPoints = (p, w) =>
  rounded(Object.values(p.collection[w]).reduce((n, v) => n + v, 0));
export const collectionCount = (p, w) =>
  Object.values(p.collection[w]).reduce((n, v) => n + Math.floor(v / 100), 0);
export const ownedQuality = (p, w, q) => !!QUALITIES[q] && p.collection[w]?.[q] >= 100;
// 已解锁种类原均分份额减半，将余量分给未解锁种类。
export function weaponDropChances(profile) {
  const weapons = Object.keys(WEAPONS);
  const count = weapons.length;
  const unlocked = new Set(
    weapons.filter((w) =>
      Object.keys(QUALITIES).some((q) => {
        const points = profile?.collection?.[w]?.[q];
        return Number.isFinite(points) && points >= 100;
      }),
    ),
  );
  const locked = count - unlocked.size;
  const base = 1 / count;
  // Halve the original equal share once, then distribute the remainder to locked types.
  // An absent profile preserves equal sampling for standalone callers.
  return Object.fromEntries(
    weapons.map((w) => [
      w,
      !locked || !unlocked.size
        ? base
        : unlocked.has(w)
          ? base / 2
          : base + (unlocked.size * base) / (2 * locked),
    ]),
  );
}
// 先抽武器种类，再独立按品质权重抽取，每层100点。
export function rollReward(floor, random = Math.random, profile) {
  const chances = Object.entries(weaponDropChances(profile));
  let weapon = chances.at(-1)[0];
  let weaponPick = random();
  for (const [id, chance] of chances) {
    weaponPick -= chance;
    if (weaponPick < 0) {
      weapon = id;
      break;
    }
  }
  let pick = random() * 100;
  let quality = 'common';
  for (const [id, q] of Object.entries(QUALITIES)) {
    pick -= q.weight;
    if (pick < 0) {
      quality = id;
      break;
    }
  }
  return { id: `node-${floor}`, floor, weapon, quality, amount: 100 };
}

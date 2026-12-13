// 创建3版档案并读取1/2/3版旧档，保留收藏和天赋并迁移F技能、被动选择。
import { WEAPONS } from '../weapons/weapons-index.js';
import { QUALITIES } from '../weapons/weapon-qualities.js';
import { ownedQuality } from '../weapons/weapon-collection.js';
import { CHARACTERS, TALENTS, characterBuild } from '../characters/characters-index.js';
import { rounded } from '../core/core-math.js';
export const defaultProfile = () => ({
  version: 3,
  loadout: { character: 'wanderer', weapon: 'blade', quality: 'common' },
  collection: Object.fromEntries(
    Object.keys(WEAPONS).map((w) => [
      w,
      Object.fromEntries(
        Object.keys(QUALITIES).map((q) => [q, w === 'blade' && q === 'common' ? 100 : 0]),
      ),
    ]),
  ),
  characters: Object.fromEntries(
    Object.entries(CHARACTERS).map(([id, c]) => [
      id,
      { points: 3, talents: [], passive: c.defaultPassive, skill: c.skills[0] },
    ]),
  ),
});
// 读取及清洗旧档，非法字段使用默认值。
export function loadProfile(raw) {
  const out = defaultProfile();
  try {
    const p = JSON.parse(raw);
    if (p?.version === 1 && Number.isFinite(p.glaivePoints) && p.glaivePoints >= 0) {
      out.collection.glaive.common = rounded(p.glaivePoints);
      return out;
    }
    if (p?.version !== 2 && p?.version !== 3) {
      return out;
    }
    for (const w of Object.keys(WEAPONS)) {
      for (const q of Object.keys(QUALITIES)) {
        const n = p.collection?.[w]?.[q];
        if (Number.isFinite(n) && n >= 0) {
          out.collection[w][q] = rounded(n);
        }
      }
    }
    out.collection.blade.common = Math.max(100, out.collection.blade.common);
    if (CHARACTERS[p.loadout?.character]) {
      out.loadout.character = p.loadout.character;
    }
    if (ownedQuality(out, p.loadout?.weapon, p.loadout?.quality)) {
      out.loadout.weapon = p.loadout.weapon;
      out.loadout.quality = p.loadout.quality;
    }
    for (const [id, c] of Object.entries(out.characters)) {
      const stored = p.characters?.[id];
      if (!stored) {
        continue;
      }
      if (Number.isInteger(stored.points) && stored.points >= 0) {
        c.points = stored.points;
      }
      for (const t of TALENTS) {
        if (stored.talents?.includes(t.id) && t.requires.every((r) => c.talents.includes(r))) {
          c.talents.push(t.id);
        }
      }
      const build = characterBuild(id, stored);
      c.passive = build.passive;
      c.skill = build.skill;
    }
  } catch {}
  return out;
}

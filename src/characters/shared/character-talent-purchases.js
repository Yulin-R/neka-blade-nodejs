// 校验天赋前置与点数并购买，免费重置时按已学节点返还点数。
import { TALENTS } from './character-talents.js';
// 检查点数、前置和重复学习后扣除费用。
export function learnTalent(profile, character, id) {
  const c = profile.characters[character];
  const t = TALENTS.find((t) => t.id === id);
  if (
    !c ||
    !t ||
    c.talents.includes(id) ||
    c.points < t.cost ||
    !t.requires.every((r) => c.talents.includes(r))
  ) {
    return false;
  }
  c.points -= t.cost;
  c.talents.push(id);
  return true;
}
// 返还当前角色已学天赋消耗并清空学习列表。
export function resetTalents(profile, character) {
  const c = profile.characters[character];
  if (!c) {
    return;
  }
  c.points += TALENTS.filter((t) => c.talents.includes(t.id)).reduce((n, t) => n + t.cost, 0);
  c.talents = [];
}

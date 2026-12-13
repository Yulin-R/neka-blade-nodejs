// 把单一被动、单一主动和天赋合并为战斗构筑；兼容原双技能槽存档。
import { CHARACTERS, PASSIVES } from './character-registry.js';
import { TALENTS } from './shared/character-talents.js';
// 兼容旧技能ID：旧震地／霜时分别迁移为当前根缚／星域，不再注册旧效果。
export const SKILL_ALIASES = { tremor: 'rootBind', frost: 'starField' };
// 校验职业选择，组合唯一被动、F技能和天赋。
export function characterBuild(character = 'wanderer', config = {}) {
  const id = CHARACTERS[character] ? character : 'wanderer';
  const c = CHARACTERS[id];
  const talents = TALENTS.filter((t) => config.talents?.includes(t.id)).map((t) => t.id);
  const has = (id) => talents.includes(id);
  const passive = c.passives.includes(config.passive) ? config.passive : c.defaultPassive;
  const bonus = PASSIVES[passive];
  // 新档使用单一skill；旧双槽档优先保留原F槽，失效配置回落到职业第一项。
  const requested = config.skill ?? config.skills?.[1] ?? config.skills?.[0];
  const mapped = SKILL_ALIASES[requested] || requested;
  const skill = c.skills.includes(mapped) ? mapped : c.skills[0];
  return {
    character: id,
    passive,
    skill,
    skills: [null, skill],
    talents,
    maxGuard: 2 + (bonus.guard || 0) + (has('endurance') ? 1 : 0),
    startFocus: 50 + (has('flow') ? 10 : 0),
    speed: (bonus.speed || 1) * (has('stride') ? 1.1 : 1),
    parryBonus: bonus.parryBonus || 0,
    parriesPerHeal: bonus.parriesPerHeal || 0,
    healsPerRoom: bonus.healsPerRoom || 0,
    costReduction: (bonus.costReduction || 0) + (has('reserve') ? 5 : 0),
    cooldown: (bonus.cooldown || 1) * (has('rhythm') ? 0.85 : 1),
    skillPower: has('mastery') ? 1 : 0,
  };
}

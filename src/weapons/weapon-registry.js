// 注册六把武器、简介与动作表，缺省回退巡行刀。
import { weaponData as blade, weaponGuide as bladeGuide } from './blade/blade-data.js';
import {
  weaponData as glaive,
  weaponGuide as glaiveGuide,
  combatRules as glaiveCombatRules,
} from './glaive/glaive-data.js';
import { weaponData as bow, weaponGuide as bowGuide } from './bow/bow-data.js';
import { weaponData as staff, weaponGuide as staffGuide } from './staff/staff-data.js';
import { weaponData as rapier, weaponGuide as rapierGuide } from './rapier/rapier-data.js';
import { weaponData as hammer, weaponGuide as hammerGuide } from './hammer/hammer-data.js';
import { validateWeaponTags } from './weapon-tags.js';
export const WEAPONS = { blade, glaive, bow, staff, rapier, hammer };
validateWeaponTags(WEAPONS);
export const WEAPON_GUIDES = {
  blade: bladeGuide,
  glaive: glaiveGuide,
  bow: bowGuide,
  staff: staffGuide,
  rapier: rapierGuide,
  hammer: hammerGuide,
};
export const movesFor = (weapon) => (WEAPONS[weapon] || WEAPONS.blade).moves;

const defaultCombatRules = { shieldBreakStun: 90 };
const combatRules = Object.assign(Object.create(null), { glaive: glaiveCombatRules });
// 保留未知武器时的原有默认命中参数，不影响 movesFor 的回退规则。
export const combatRulesFor = (weapon) => combatRules[weapon] || defaultCombatRules;

// 武器模块公共入口；单把武器的攻击数据和绘制分别留在对应目录。
export * from './weapon-registry.js';
export {
  WEAPON_TAGS,
  buildWeaponTagIndex,
  parseWeaponTag,
  weaponsForTagFilters,
} from './weapon-tags.js';
export { MOVES } from './blade/blade-data.js';
export { LONG_MOVES } from './glaive/glaive-data.js';
export { RAPIER_MOVES } from './rapier/rapier-data.js';
export { HAMMER_MOVES } from './hammer/hammer-data.js';
export { shotAim, shotSpreads } from './shared/weapon-aim.js';
export { shotGuide } from './shared/weapon-range-guide.js';
export { damageForQuality } from './shared/weapon-damage.js';

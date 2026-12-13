// 星术师的身份和基础属性；攻击数据通过对应attacks文件组合。
// 人物身份、配色、被动和主动技能清单；ID用于存档，显示名可独立调整。
export const characterData = {
  name: '星术师',
  title: '星光的织者',
  color: '#ad8ad5',
  shade: '#554571',
  light: '#e6c1f2',
  skills: ['starburst', 'mend', 'starField'],
  passives: ['spiritHeart', 'arcaneLoop'],
  defaultPassive: 'spiritHeart',
};
// 族属仅用于背景介绍，不改变战斗数值。
export const characterLore = { race: '维兰人' };

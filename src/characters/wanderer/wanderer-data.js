// 浪客的身份和基础属性；攻击数据通过对应attacks文件组合。
// 人物身份、配色、被动和主动技能清单；ID用于存档，显示名可独立调整。
export const characterData = {
  name: '浪客',
  title: '风行的旅人',
  color: '#6e9cdd',
  shade: '#2a416f',
  light: '#a5caff',
  skills: ['focus', 'windstep', 'windWave', 'bladeWave', 'windBind'],
  passives: ['roamingHeart', 'drifter'],
  defaultPassive: 'roamingHeart',
};
// 族属仅用于背景介绍，不改变战斗数值。
export const characterLore = { race: '维兰人' };

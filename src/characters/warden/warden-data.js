// 林卫的身份和基础属性；攻击数据通过对应attacks文件组合。
// 人物身份、配色、被动和主动技能清单；ID用于存档，显示名可独立调整。
export const characterData = {
  name: '林卫',
  title: '林间守誓者',
  color: '#77aa71',
  shade: '#355c4b',
  light: '#c2d999',
  skills: ['bulwark', 'restore', 'rootBind'],
  passives: ['ancientHeart', 'tenacity'],
  defaultPassive: 'tenacity',
};
// 族属仅用于背景介绍，不改变战斗数值。
export const characterLore = { race: '艾尔森族' };

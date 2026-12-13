// 普通/精良/稀有/史诗的权重与伤害倍率；收藏达到单品质100点可装备。
export const QUALITIES = {
  common: {
    name: '普通',
    color: '#b7c9bc',
    // 品质抽取权重，总和100
    weight: 60,
    // 本品质的伤害倍率（相对普通品质）
    power: 1,
  },
  fine: {
    name: '精良',
    color: '#85d5a0',
    // 品质抽取权重，总和100
    weight: 25,
    // 本品质的伤害倍率（相对普通品质）
    power: 1.15,
  },
  rare: {
    name: '稀有',
    color: '#8fc9f5',
    // 品质抽取权重，总和100
    weight: 12,
    // 本品质的伤害倍率（相对普通品质）
    power: 1.35,
  },
  epic: {
    name: '史诗',
    color: '#d5a5f2',
    // 品质抽取权重，总和100
    weight: 3,
    // 本品质的伤害倍率（相对普通品质）
    power: 1.6,
  },
};

// 天赋的显示、消耗、前置与节点行；效果在character-build中汇总。
export const TALENTS = [
  {
    id: 'flow',
    name: '静心',
    description: '入房专注 +10',
    // 学习此天赋所需的天赋点数
    cost: 1,
    requires: [],
    row: 0,
  },
  {
    id: 'stride',
    name: '轻身',
    description: '移动速度 +10%',
    // 学习此天赋所需的天赋点数
    cost: 1,
    requires: [],
    row: 0,
  },
  {
    id: 'reserve',
    name: '节流',
    description: '技能消耗 -5',
    // 学习此天赋所需的天赋点数
    cost: 1,
    requires: ['flow'],
    row: 1,
  },
  {
    id: 'rhythm',
    name: '回响',
    description: '技能冷却 -15%',
    // 学习此天赋所需的天赋点数
    cost: 1,
    requires: ['flow'],
    row: 1,
  },
  {
    id: 'endurance',
    name: '不屈',
    description: '最大护势 +1',
    // 学习此天赋所需的天赋点数
    cost: 1,
    requires: ['stride'],
    row: 1,
  },
  {
    id: 'mastery',
    name: '星林共鸣',
    description: '伤害型技能基础伤害 +1',
    // 学习此天赋所需的天赋点数
    cost: 2,
    requires: ['reserve', 'rhythm'],
    row: 2,
  },
];

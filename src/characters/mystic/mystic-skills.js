// 星术师的F键可选主动技能及基础消耗、冷却和控制参数。
// 本职业可由F键施放的主动技能；所有时间以60Hz逻辑帧记录。
// cost为基础专注消耗，cooldown为基础冷却；被动与天赋由character-build统一修正。
export const characterSkills = {
  starburst: {
    name: '星芒',
    description: '向前发射三道星光，各造成1点基础伤害；弹速16，寿命76帧',
    // 技能基础专注消耗
    cost: 30,
    // 基础冷却逻辑帧数
    cooldown: 240,
    kind: 'fan',
    // 基础伤害；品质和天赋在结算时修正
    power: 1,
    // 基础移动或弹体速度（单位/秒）
    speed: 16,
    // 弹体存续的逻辑帧数
    life: 76,
    // 每颗弹体相对中心方向的偏角（弧度）
    spreads: [-0.2, 0, 0.2],
  },
  mend: {
    name: '星愈',
    description: '恢复一点护势并获得0.5秒保护',
    // 技能基础专注消耗
    cost: 50,
    // 基础冷却逻辑帧数
    cooldown: 600,
    kind: 'heal',
    // 治疗额外受击保护帧数
    protection: 30,
  },
  starField: {
    name: '星域',
    description:
      '在当前位置展开半径4单位的星光领域，持续3秒；领域内普通敌人移动及攻击速度降至70%，首领降至80%；不影响已发弹体',
    // 技能基础专注消耗
    cost: 40,
    // 基础冷却逻辑帧数
    cooldown: 480,
    kind: 'field',
    // 作用半径（世界单位）
    radius: 4,
    // 效果持续逻辑帧数
    duration: 180,
    // 普通目标移动/攻击动作速度倍率
    actionRate: 0.7,
    // 首领移动/攻击动作速度倍率
    bossActionRate: 0.8,
  },
};

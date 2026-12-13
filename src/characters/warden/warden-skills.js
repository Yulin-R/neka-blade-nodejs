// 林卫的F键可选主动技能及基础消耗、冷却和控制参数。
// 本职业可由F键施放的主动技能；所有时间以60Hz逻辑帧记录。
// cost为基础专注消耗，cooldown为基础冷却；被动与天赋由character-build统一修正。
export const characterSkills = {
  bulwark: {
    name: '森之壁',
    description: '3秒内抵挡一次普通伤害；不能抵挡致命类技能',
    // 技能基础专注消耗
    cost: 30,
    // 基础冷却逻辑帧数
    cooldown: 360,
    kind: 'barrier',
    // 效果持续逻辑帧数
    duration: 180,
  },
  restore: {
    name: '森之息',
    description: '恢复一点护势',
    // 技能基础专注消耗
    cost: 50,
    // 基础冷却逻辑帧数
    cooldown: 480,
    kind: 'heal',
  },
  rootBind: {
    name: '根缚',
    description: '周围4单位内普通敌人定身0.5秒；不能移动，但仍可攻击；不影响首领',
    // 技能基础专注消耗
    cost: 35,
    // 基础冷却逻辑帧数
    cooldown: 540,
    kind: 'root',
    // 作用半径（世界单位）
    radius: 4,
    // 效果持续逻辑帧数
    duration: 30,
  },
};

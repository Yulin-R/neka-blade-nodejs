// 浪客的F键可选主动技能及基础消耗、冷却和控制参数。
// 本职业可由F键施放的主动技能；所有时间以60Hz逻辑帧记录。
// cost为基础专注消耗，cooldown为基础冷却；被动与天赋由character-build统一修正。
export const characterSkills = {
  focus: {
    name: '凝神',
    description: '敌方时间降至40%，持续1秒',
    // 技能基础专注消耗
    cost: 50,
    // 基础冷却逻辑帧数
    cooldown: 180,
    kind: 'slow',
    // 效果持续逻辑帧数
    duration: 60,
  },
  windstep: {
    name: '疾风步',
    description: '以自身移动速度的5倍向前突进5单位，遇墙体或敌人停止；不提供无敌',
    // 技能基础专注消耗
    cost: 25,
    // 基础冷却逻辑帧数
    cooldown: 300,
    kind: 'dash',
    // 最大冲刺距离（世界单位），遇阻挡可提前停止
    distance: 5,
    // 相对基础行走速度的冲刺倍数
    speedMultiplier: 5,
  },
  windWave: {
    name: '风浪',
    description:
      '推开4单位内普通敌人并打断其近战起手；首领仅移动速度降至70%，持续0.5秒；不造成伤害',
    // 技能基础专注消耗
    cost: 30,
    // 基础冷却逻辑帧数
    cooldown: 420,
    kind: 'push',
    // 作用半径（世界单位）
    radius: 4,
    // 普通敌人被推开的距离（世界单位）
    pushDistance: 1.5,
    // 首领移动速度倍率
    bossMoveRate: 0.7,
    // 首领短暂缓行持续帧数
    bossDuration: 30,
  },
  bladeWave: {
    name: '风刃',
    description: '发射破盾风刃，造成2点基础伤害',
    // 技能基础专注消耗
    cost: 30,
    // 基础冷却逻辑帧数
    cooldown: 240,
    kind: 'bolt',
    // 基础伤害；品质和天赋在结算时修正
    power: 2,
    // 基础移动或弹体速度（单位/秒）
    speed: 18,
    // 弹体存续的逻辑帧数
    life: 120,
    // 命中正面盾牌时可破盾
    breakShield: true,
  },
  windBind: {
    name: '风缚',
    description:
      '前方4单位、90°扇形内普通敌人移动速度降至40%，首领降至70%，持续1.5秒；不影响攻击与已发弹体',
    // 技能基础专注消耗
    cost: 35,
    // 基础冷却逻辑帧数
    cooldown: 480,
    kind: 'moveSlow',
    // 作用半径（世界单位）
    radius: 4,
    // 扇形半角（弧度），总角度为两倍
    halfAngle: 0.7853981633974483,
    // 普通目标移动速度倍率
    moveRate: 0.4,
    // 首领移动速度倍率
    bossMoveRate: 0.7,
    // 效果持续逻辑帧数
    duration: 90,
  },
};

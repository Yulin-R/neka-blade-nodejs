// 星术师的被动二选一；仅所选条目进入战斗构筑。
// 本职业被动二选一；仅所选条目生效，数值缺省表示不增加对应属性。
export const characterPassives = {
  spiritHeart: {
    name: '灵心',
    description: '主动技能消耗减少10点专注',
    // 主动专注消耗减免
    costReduction: 10,
  },
  arcaneLoop: {
    name: '秘术回环',
    description: '主动技能冷却时间缩短15%',
    // 被动冷却倍率，与天赋倍率相乘后取整为逻辑帧
    cooldown: 0.85,
  },
};

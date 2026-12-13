// 浪客的被动二选一；仅所选条目进入战斗构筑。
// 本职业被动二选一；仅所选条目生效，数值缺省表示不增加对应属性。
export const characterPassives = {
  roamingHeart: {
    name: '游心',
    description: '成功招架额外回复5点专注（15+5）；成功闪避仍为15点',
    // 成功招架额外专注；不增加闪避收益
    parryBonus: 5,
  },
  drifter: {
    name: '漂泊',
    description: '初始移动速度提高10%',
    // 被动移动速度倍率，与天赋倍率相乘
    speed: 1.1,
  },
};

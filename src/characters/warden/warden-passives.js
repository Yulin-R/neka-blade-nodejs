// 林卫的被动二选一；仅所选条目进入战斗构筑。
// 本职业被动二选一；仅所选条目生效，数值缺省表示不增加对应属性。
export const characterPassives = {
  ancientHeart: {
    name: '古木之心',
    description: '护势未满时，每成功招架3次回复1点护势；每房最多回复2次',
    // 每次恢复护势需要的成功招架数
    parriesPerHeal: 3,
    // 每个房间的最大被动治疗次数
    healsPerRoom: 2,
  },
  tenacity: {
    name: '坚韧',
    description: '最大护势增加1点',
    // 基础最大护势增量
    guard: 1,
  },
};

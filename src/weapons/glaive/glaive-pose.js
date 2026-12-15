// 坠星长刀专属持握和动作参数，角度为弧度、位置为表现像素。
export const weaponMotion = {
  // 武器默认持握角度（弧度）
  rest: -0.45,
  // 是否采用双手辅助持握
  twoHanded: true,
  rapier: false,
  // 攻击最高抬起角度（弧度）
  raised: -2.05,
  // 轻击下劈结束角度（弧度）
  down: 0.5,
  // 重击下劈结束角度（弧度）
  heavyDown: 0.5,
  // 有效动作中手臂前伸像素
  reach: 12,
  // 第二段补足比第一段更远的剑尖距离
  secondReach: 16,
  // 重击保留长剑实体，同时由更长的挥光补足范围
  heavyReach: 14,
};

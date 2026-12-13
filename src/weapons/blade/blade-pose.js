// 巡行刀专属持握和动作参数，角度为弧度、位置为表现像素。
export const weaponMotion = {
  // 武器默认持握角度（弧度）
  rest: 0.65,
  // 是否采用双手辅助持握
  twoHanded: false,
  rapier: false,
  // 攻击最高抬起角度（弧度）
  raised: -2.05,
  // 轻击下劈结束角度（弧度）
  down: 0.85,
  // 重击下劈结束角度（弧度）
  heavyDown: 1,
  // 有效动作中手臂前伸像素
  reach: 12,
};

// 弩手的攻击时序、距离、锁定和弹体参数，时间单位为60Hz逻辑帧。
export const attacks = {
  // 起手/首次生效帧
  start: 36,
  // 近战有效帧数；远程另按发射时点处理
  active: 0,
  // 完整动作总帧数
  end: 84,
  // 敌方弹体速度（单位/秒）
  projectileSpeed: 12,
  // 敌方弹体寿命逻辑帧数
  projectileLife: 180,
  // 每颗弹体相对中心方向的偏角（弧度）
  spreads: [0],
  projectileVisual: 'arrow',
  // 远程停止追踪玩家的锁定帧
  aimLock: 24,
};

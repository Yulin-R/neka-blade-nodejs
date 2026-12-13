// 古树王庭的身份和基础属性；攻击数据通过对应attacks文件组合。
export const bossData = {
  name: '古树王庭',
  // 首领固定最大生命
  maxHp: 26,
  // 首领基础追近速度（单位/秒）
  moveSpeed: 3,
  // 每招后待机逻辑帧数
  idle: 36,
  // 敌方弹体速度（单位/秒）
  projectileSpeed: 16,
  // 是否同时生成两个落雷区
  doubleDoom: true,
  // 是否最终首领
  final: true,
};

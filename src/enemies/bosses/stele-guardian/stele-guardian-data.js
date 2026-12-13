// 断碑守卫的身份和基础属性；攻击数据通过对应attacks文件组合。
export const bossData = {
  name: '断碑守卫',
  // 首领固定最大生命
  maxHp: 18,
  // 首领基础追近速度（单位/秒）
  moveSpeed: 2.4,
  // 每招后待机逻辑帧数
  idle: 54,
  // 敌方弹体速度（单位/秒）
  projectileSpeed: 12,
  // 是否同时生成两个落雷区
  doubleDoom: false,
  // 是否最终首领
  final: false,
};

// 风针细剑的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const RAPIER_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 3,
      // 近战有效帧数；远程另按发射时点处理
      active: 2,
      // 完整动作总帧数
      end: 13,
      // 前方判定距离（世界单位）
      range: 2.83,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 0.5,
      swingTo: -0.4,
      // 相对攻击中心的纵向下界
      low: -0.45,
      // 相对攻击中心的纵向上界
      high: 0.45,
      // 允许闪避取消的动作帧
      cancel: 10,
    },
    light2: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 4,
      // 近战有效帧数；远程另按发射时点处理
      active: 2,
      // 完整动作总帧数
      end: 15,
      // 前方判定距离（世界单位）
      range: 2.83,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 0.65,
      swingTo: -0.55,
      // 相对攻击中心的纵向下界
      low: -0.5,
      // 相对攻击中心的纵向上界
      high: 0.5,
      // 允许闪避取消的动作帧
      cancel: 12,
    },
    air: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 3,
      // 近战有效帧数；远程另按发射时点处理
      active: 3,
      // 完整动作总帧数
      end: 15,
      // 前方判定距离（世界单位）
      range: 2.83,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 0.35,
      swingTo: -0.8,
      // 相对攻击中心的纵向下界
      low: -0.8,
      // 相对攻击中心的纵向上界
      high: 0.45,
      // 允许闪避取消的动作帧
      cancel: 12,
    },
    heavy: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1.8,
      // 起手/首次生效帧
      start: 10,
      // 近战有效帧数；远程另按发射时点处理
      active: 3,
      // 完整动作总帧数
      end: 29,
      // 前方判定距离（世界单位）
      range: 4,
      maxTargets: 3,
      hitShape: 'thrust',
      thickness: 0.08,
      hitY: -0.15,
      // 相对攻击中心的纵向下界
      low: -0.3,
      // 相对攻击中心的纵向上界
      high: 0.3,
      // 允许闪避取消的动作帧
      cancel: 23,
      // 启用细剑窄直刺表现与近远排序
      thrust: true,
    },
  },
};
export const weaponData = {
  ...{
    name: '风针细剑',
    description: '短幅快劈 · 远距直线贯穿',
  },
  tags: [
    'type_combat:melee', // 战斗类别：近战
    'type_family:sword', // 武器大类：剑类
    'type_weapon:rapier', // 武器细类：细剑
  ],
  moves: RAPIER_MOVES,
};
export const weaponGuide = {
  light: '两段短幅快劈、空中劈，每段最多命中1个目标',
  heavy: '原地窄直刺，可破盾，最多命中3个目标，每个目标只命中一次',
  boss: '核心暴露时，近战重击可处决',
};

// 巡行刀的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 5,
      // 近战有效帧数；远程另按发射时点处理
      active: 3,
      // 完整动作总帧数
      end: 18,
      // 前方判定距离（世界单位）
      range: 1.95,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 0.85,
      swingTo: -0.65,
      // 相对攻击中心的纵向下界
      low: -0.65,
      // 相对攻击中心的纵向上界
      high: 0.65,
      // 允许闪避取消的动作帧
      cancel: 12,
    },
    light2: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 6,
      // 近战有效帧数；远程另按发射时点处理
      active: 3,
      // 完整动作总帧数
      end: 22,
      // 前方判定距离（世界单位）
      range: 1.95,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 1,
      swingTo: -0.8,
      // 相对攻击中心的纵向下界
      low: -0.7,
      // 相对攻击中心的纵向上界
      high: 0.7,
      // 允许闪避取消的动作帧
      cancel: 15,
    },
    air: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1,
      // 起手/首次生效帧
      start: 5,
      // 近战有效帧数；远程另按发射时点处理
      active: 4,
      // 完整动作总帧数
      end: 20,
      // 前方判定距离（世界单位）
      range: 2,
      maxTargets: 1,
      hitShape: 'slash',
      swingFrom: 0.5,
      swingTo: -1,
      // 相对攻击中心的纵向下界
      low: -1,
      // 相对攻击中心的纵向上界
      high: 0.5,
      // 允许闪避取消的动作帧
      cancel: 15,
    },
    heavy: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 2,
      // 起手/首次生效帧
      start: 18,
      // 近战有效帧数；远程另按发射时点处理
      active: 4,
      // 完整动作总帧数
      end: 42,
      // 前方判定距离（世界单位）
      range: 2.8,
      maxTargets: 2,
      hitShape: 'slash',
      swingFrom: 1.15,
      swingTo: -0.8,
      // 相对攻击中心的纵向下界
      low: -0.75,
      // 相对攻击中心的纵向上界
      high: 0.75,
      // 允许闪避取消的动作帧
      cancel: 34,
    },
  },
};
export const weaponData = {
  ...{
    name: '巡行刀',
    description: '快速连斩 · 灵活反弹',
  },
  tags: [
    'type_combat:melee', // 战斗类别：近战
    'type_family:blade', // 武器大类：刀类
    'type_weapon:blade', // 武器细类：刀
  ],
  moves: MOVES,
};
export const weaponGuide = {
  light: '两段连斩、空中下劈，每段最多命中1个目标',
  heavy: '近身重斩，可破盾，最多命中2个目标',
  boss: '核心暴露时，近战重击可处决',
};

// 裂岩重锤的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const HAMMER_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 2,
      // 起手/首次生效帧
      start: 15,
      // 近战有效帧数；远程另按发射时点处理
      active: 5,
      // 完整动作总帧数
      end: 42,
      // 前方判定距离（世界单位）
      range: 2,
      maxTargets: 1,
      hitShape: 'hammer',
      // 相对攻击中心的纵向下界
      low: -0.9,
      // 相对攻击中心的纵向上界
      high: 0.9,
      // 允许闪避取消的动作帧
      cancel: 34,
      // 命中正面盾牌时可破盾
      breakShield: true,
    },
    light2: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 2,
      // 起手/首次生效帧
      start: 18,
      // 近战有效帧数；远程另按发射时点处理
      active: 5,
      // 完整动作总帧数
      end: 48,
      // 前方判定距离（世界单位）
      range: 2,
      maxTargets: 1,
      hitShape: 'hammer',
      // 相对攻击中心的纵向下界
      low: -0.9,
      // 相对攻击中心的纵向上界
      high: 1,
      // 允许闪避取消的动作帧
      cancel: 40,
      // 命中正面盾牌时可破盾
      breakShield: true,
    },
    air: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 2,
      // 起手/首次生效帧
      start: 15,
      // 近战有效帧数；远程另按发射时点处理
      active: 5,
      // 完整动作总帧数
      end: 42,
      // 前方判定距离（世界单位）
      range: 2,
      maxTargets: 1,
      hitShape: 'hammer',
      // 相对攻击中心的纵向下界
      low: -1.2,
      // 相对攻击中心的纵向上界
      high: 0.8,
      // 允许闪避取消的动作帧
      cancel: 34,
      // 命中正面盾牌时可破盾
      breakShield: true,
    },
    heavy: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 4,
      // 起手/首次生效帧
      start: 40,
      // 近战有效帧数；远程另按发射时点处理
      active: 6,
      // 完整动作总帧数
      end: 84,
      // 前方判定距离（世界单位）
      range: 2.8,
      maxTargets: 2,
      hitShape: 'hammer',
      // 相对攻击中心的纵向下界
      low: -1,
      // 相对攻击中心的纵向上界
      high: 1,
      // 允许闪避取消的动作帧
      cancel: 76,
      // 命中正面盾牌时可破盾
      breakShield: true,
      // 真实武器命中盾卫时可直接击杀
      executeShield: true,
    },
  },
};
export const weaponData = {
  ...{
    name: '裂岩重锤',
    description: '缓慢重砸 · 轻破盾重碎盾卫',
  },
  tags: [
    'type_combat:melee', // 战斗类别：近战
    'type_family:hammer', // 武器大类：锤类
    'type_weapon:heavy_hammer', // 武器细类：重锤
  ],
  moves: HAMMER_MOVES,
};
export const weaponGuide = {
  light: '两段重砸、空中砸击，正面可破盾，每段最多命中1个目标',
  heavy: '原地重砸，一击破盾并击杀盾卫，最多命中2个目标，收招较长',
  boss: '核心暴露时，近战重击可处决',
};

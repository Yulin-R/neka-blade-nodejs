// 坠星长刀的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';

// 长刀的通用命中修正；技能和实际武器命中继续由战斗层区分。
export const combatRules = { shieldBreakStun: 120 };
export const LONG_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1.5,
      // 起手/首次生效帧
      start: 10,
      // 近战有效帧数；远程另按发射时点处理
      active: 5,
      // 完整动作总帧数
      end: 30,
      // 前方判定距离（世界单位）
      range: 3.2,
      // 相对攻击中心的纵向下界
      low: -0.9,
      // 相对攻击中心的纵向上界
      high: 0.9,
      // 允许闪避取消的动作帧
      cancel: 22,
    },
    light2: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1.5,
      // 起手/首次生效帧
      start: 14,
      // 近战有效帧数；远程另按发射时点处理
      active: 5,
      // 完整动作总帧数
      end: 38,
      // 前方判定距离（世界单位）
      range: 3.7,
      // 相对攻击中心的纵向下界
      low: -0.9,
      // 相对攻击中心的纵向上界
      high: 1,
      // 允许闪避取消的动作帧
      cancel: 30,
    },
    air: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 1.5,
      // 起手/首次生效帧
      start: 9,
      // 近战有效帧数；远程另按发射时点处理
      active: 6,
      // 完整动作总帧数
      end: 28,
      // 前方判定距离（世界单位）
      range: 3,
      // 相对攻击中心的纵向下界
      low: -1.6,
      // 相对攻击中心的纵向上界
      high: 0.6,
      // 允许闪避取消的动作帧
      cancel: 22,
    },
    heavy: {
      // 单次命中的普通品质伤害；普通敌人与未暴露首领共用。
      power: 3,
      // 起手/首次生效帧
      start: 26,
      // 近战有效帧数；远程另按发射时点处理
      active: 6,
      // 完整动作总帧数
      end: 56,
      // 前方判定距离（世界单位）
      range: 4.2,
      // 相对攻击中心的纵向下界
      low: -1,
      // 相对攻击中心的纵向上界
      high: 1,
      // 允许闪避取消的动作帧
      cancel: 48,
      // 重击有效期间向前踏步速度（单位/秒）
      step: 8,
    },
  },
  parry: {
    // 起手/首次生效帧
    start: 3,
    // 近战有效帧数；远程另按发射时点处理
    active: 5,
    // 完整动作总帧数
    end: 32,
    // 作用半径（世界单位）
    radius: 2,
  },
};
export const weaponData = {
  ...{
    name: '坠星长刀',
    description: '双手下劈 · 远距踏斩',
  },
  moves: LONG_MOVES,
};
export const weaponGuide = {
  light: '两段大幅下劈、空中斩',
  heavy: '踏步重劈，可破盾',
  boss: '核心暴露时，近战重击可处决',
};

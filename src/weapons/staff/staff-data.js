// 星枝法杖的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const STAFF_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 起手/首次生效帧
      start: 19,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 38,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1.2,
      // 基础移动或弹体速度（单位/秒）
      speed: 14,
      // 弹体存续的逻辑帧数
      life: 36,
      // 发射后允许闪避取消
      cancel: 29,
    },
    light2: {
      // 起手/首次生效帧
      start: 21,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 40,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1.2,
      // 基础移动或弹体速度（单位/秒）
      speed: 14,
      // 弹体存续的逻辑帧数
      life: 36,
      // 发射后允许闪避取消
      cancel: 31,
    },
    air: {
      // 起手/首次生效帧
      start: 19,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 38,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1.2,
      // 基础移动或弹体速度（单位/秒）
      speed: 14,
      // 弹体存续的逻辑帧数
      life: 36,
      // 发射后允许闪避取消
      cancel: 29,
    },
    heavy: {
      // 起手/首次生效帧
      start: 34,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 58,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 2,
      // 基础移动或弹体速度（单位/秒）
      speed: 11,
      // 弹体存续的逻辑帧数
      life: 42,
      fan: true,
      // 允许闪避取消的动作帧
      cancel: 44,
    },
  },
};
export const weaponData = {
  ...{
    name: '星枝法杖',
    description: '星光弹 · 蓄力三向散射破盾',
    ranged: true,
  },
  tags: [
    'type_combat:ranged', // 战斗类别：远程
    'type_family:staff', // 武器大类：法杖类
    'type_weapon:three_way_staff', // 武器细类：三向法杖
  ],
  moves: STAFF_MOVES,
};
export const weaponGuide = {
  light: '星光弹、空中射击',
  heavy: '三向散射，同一轮的多颗弹体可重复命中同一目标',
  boss: '核心暴露时连续命中两轮重击可击破核心',
};

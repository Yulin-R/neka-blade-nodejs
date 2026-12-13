// 星枝法杖的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const STAFF_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 起手/首次生效帧
      start: 16,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 34,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 13,
      // 弹体存续的逻辑帧数
      life: 54,
    },
    light2: {
      // 起手/首次生效帧
      start: 18,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 36,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 13,
      // 弹体存续的逻辑帧数
      life: 54,
    },
    air: {
      // 起手/首次生效帧
      start: 16,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 34,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 13,
      // 弹体存续的逻辑帧数
      life: 54,
    },
    heavy: {
      // 起手/首次生效帧
      start: 36,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 60,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 2,
      // 基础移动或弹体速度（单位/秒）
      speed: 10,
      // 弹体存续的逻辑帧数
      life: 60,
      fan: true,
      // 允许闪避取消的动作帧
      cancel: 52,
    },
  },
};
export const weaponData = {
  ...{
    name: '星枝法杖',
    description: '星光弹 · 蓄力三向散射破盾',
    ranged: true,
  },
  moves: STAFF_MOVES,
};
export const weaponGuide = {
  light: '星光弹、空中射击',
  heavy: '蓄力三向散射，可破盾，同一目标每轮只受伤一次',
  boss: '蓄力命中按当前伤害结算；不能远程处决核心',
};

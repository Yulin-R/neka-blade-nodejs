// 林弦弓的攻击帧数、范围、弹速与简介；时间以60逻辑帧/秒计算。
import { COMMON_MOVES } from '../shared/weapon-common-moves.js';
export const BOW_MOVES = {
  ...COMMON_MOVES,
  ...{
    light1: {
      // 起手/首次生效帧
      start: 14,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 30,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 30,
      // 弹体存续的逻辑帧数
      life: 17,
      // 发射后允许闪避取消
      cancel: 24,
    },
    light2: {
      // 起手/首次生效帧
      start: 16,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 32,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 30,
      // 弹体存续的逻辑帧数
      life: 17,
      // 发射后允许闪避取消
      cancel: 26,
    },
    air: {
      // 起手/首次生效帧
      start: 14,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 30,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 1,
      // 基础移动或弹体速度（单位/秒）
      speed: 30,
      // 弹体存续的逻辑帧数
      life: 17,
      // 发射后允许闪避取消
      cancel: 24,
    },
    heavy: {
      // 起手/首次生效帧
      start: 40,
      // 近战有效帧数；远程另按发射时点处理
      active: 1,
      // 完整动作总帧数
      end: 90,
      projectile: true,
      // 基础伤害；品质和天赋在结算时修正
      power: 3,
      // 基础移动或弹体速度（单位/秒）
      speed: 36,
      // 弹体存续的逻辑帧数
      life: 20,
      // 首目标之外可再贯穿的目标数
      pierce: 2,
      // 允许闪避取消的动作帧
      cancel: 50,
    },
  },
};
export const weaponData = {
  ...{
    name: '林弦弓',
    description: '直线快箭 · 蓄力贯穿破盾',
    ranged: true,
  },
  tags: [
    'type_combat:ranged', // 战斗类别：远程
    'type_family:bow', // 武器大类：弓类
    'type_weapon:piercing_bow', // 武器细类：穿透弓
  ],
  moves: BOW_MOVES,
};
export const weaponGuide = {
  light: '直线快箭、空中射击',
  heavy: '蓄力贯穿箭，可破盾，最多命中3个目标',
  boss: '核心暴露时连续命中两次重箭可击破核心',
};

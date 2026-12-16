import { clamp, ease, mix } from '../../rendering/render-math.js';
// 裂岩重锤专属持握和动作参数，角度为弧度、位置为表现像素。
export const weaponMotion = {
  // 武器默认持握角度（弧度）
  rest: -1.05,
  // 是否采用双手辅助持握
  twoHanded: true,
  rapier: false,
  // 攻击最高抬起角度（弧度）
  raised: -2.3,
  // 轻击下劈结束角度（弧度）
  down: 0.2,
  // 重击下劈结束角度（弧度）
  heavyDown: 0.2,
  // 有效动作中手臂前伸像素
  reach: 0,
  secondReach: 0,
  heavyReach: 13,
};

// Rendering and collision share this pose. Times may be fractional for swept sampling.
export function hammerAttackPose(action, move, t = action.t) {
  const wind = t < move.start ? ease(t / Math.max(1, move.start - 1)) : 1;
  const cut = t < move.start ? 0 : 1 - (1 - clamp((t - move.start + 1) / move.active)) ** 3;
  const recover =
    t < move.start
      ? 0
      : ease((t - (move.start + move.active)) / (move.end - move.start - move.active - 1));
  const down = action.kind === 'heavy' ? weaponMotion.heavyDown : weaponMotion.down;
  const reach =
    action.kind === 'heavy'
      ? weaponMotion.heavyReach
      : action.kind === 'light2'
        ? weaponMotion.secondReach
        : weaponMotion.reach;
  const lean = t < move.start ? mix(0, -0.16, wind) : mix(mix(-0.16, 0.12, cut), 0, recover);
  const handX = t < move.start ? mix(8, 0, wind) : mix(mix(0, reach, cut), 8, recover);
  const handY = t < move.start ? mix(-14, -30, wind) : mix(mix(-30, -28, cut), -14, recover);
  return {
    swing: t >= move.start && t < move.start + move.active,
    sword:
      t < move.start
        ? mix(weaponMotion.rest, weaponMotion.raised, wind)
        : mix(mix(weaponMotion.raised, down, cut), weaponMotion.rest, recover),
    handX,
    handY,
    backHandX: handX - 3,
    backHandY: handY + 2,
    lean,
    bodyX: t < move.start ? -wind : mix(cut * 1.5, 0, recover),
    bodyY: t < move.start ? -wind : mix(mix(-1, 1, cut), 0, recover),
    head: -lean * 0.45,
    cape: 2 + cut * 3 - recover * 3,
  };
}

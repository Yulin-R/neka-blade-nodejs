// 风针细剑专属持握和动作参数，角度为弧度、位置为表现像素。
export const weaponMotion = {
  // 武器默认持握角度（弧度）
  rest: -0.25,
  // 是否采用双手辅助持握
  twoHanded: false,
  rapier: true,
  // 攻击最高抬起角度（弧度）
  raised: -2.05,
  // 轻击下劈结束角度（弧度）
  down: 0.35,
  // 重击下劈结束角度（弧度）
  heavyDown: 0.35,
  // 有效动作中手臂前伸像素
  reach: 12,
};
import { clamp, mix, ease } from '../../rendering/render-math.js';
// 根据细剑起手/有效/收招生成水平直刺。
export function applyRapierThrust(pose, p, a, m, rest) {
  const t = a.t;
  const wind = ease(t / Math.max(1, m.start - 1));
  const extension = clamp((t - m.start + 1) / m.active);
  const recover = ease((t - m.start - m.active) / (m.end - m.start - m.active - 1));
  pose.thrust = true;
  pose.swing = t >= m.start && t < m.start + m.active;
  pose.handX = t < m.start ? mix(8, 3, wind) : mix(mix(3, 29, extension), 8, recover);
  pose.handY = -18;
  pose.lean = t < m.start ? -0.08 * wind : mix(0.08, 0, recover);
  pose.sword = t < m.start ? mix(rest, 0.08, wind) : mix(-pose.lean, rest, recover);
  pose.bodyX = t < m.start ? -wind : mix(2, 0, recover);
  pose.head = -pose.lean * 0.45;
  pose.backHandX = -9;
  pose.backHandY = -15;
  pose.cape = 2;
  if (p.grounded) {
    pose.frontFootX = 7;
    pose.frontFootY = 0;
    pose.backFootX = -6;
    pose.backFootY = 0;
  }
}

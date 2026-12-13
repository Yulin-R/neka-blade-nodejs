// 按受击年龄生成击退、倾斜和消失表现，不改变角色真实坐标。
import { clamp } from './render-math.js';
// 按受击经过帧数计算反馈偏移和透明度。
export function impactPose(impact, frame, dead = false) {
  const age = impact ? frame - impact.frame : 99;
  if (age < 0 || age >= 14) {
    return { x: 0, y: 0, angle: 0, alpha: 1 };
  }
  const dir = impact.dir;
  const power = impact.kind === 'block' ? 0.35 : impact.heavy ? 1.3 : 1;
  const kick = (1 - age / 14) ** 2 * power;
  return {
    x: dir * (dead ? age * 0.8 : 2.5 * kick) + Math.sin(age * 3) * kick * 0.6,
    y: dead ? -Math.sin((age / 14) * Math.PI) * 3 : -kick * 0.6,
    angle: dir * (dead ? 0.15 + age * 0.07 : 0.26 * kick),
    alpha: dead ? clamp(1 - age / 14) : 1,
  };
}

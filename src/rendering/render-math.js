// 表现层插值、缓动与0至1限制，用于姿态而非战斗结算。
export const clamp = (n) => Math.max(0, Math.min(1, n));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};

// 世界单位碰撞工具：受击框、攻击框、线段扫掠和墙体位移。
import { clamp } from './core-math.js';
import { WALL } from '../world/world-defaults.js';
// Boss torso and head at the renderer's 3x sprite scale; blade and crown are excluded.
export const hurtbox = (a, radius = a.kind === 'boss' ? 1.1 : a.kind === 'boar' ? 0.75 : 0.4) => ({
  left: a.x - radius,
  right: a.x + radius,
  bottom: a.y,
  top: a.y + (a.kind === 'boss' ? 3.85 : 1.8),
});
export const overlap = (a, b) =>
  a.left <= b.right && a.right >= b.left && a.bottom <= b.top && a.top >= b.bottom;

// First intersection along a segment. Used for swept arrows, walls and parry arcs.
export function segmentBox(x0, y0, x1, y1, box, radius = 0) {
  let lo = 0;
  let hi = 1;
  for (const [p, v, min, max] of [
    [x0, x1 - x0, box.left - radius, box.right + radius],
    [y0, y1 - y0, box.bottom - radius, box.top + radius],
  ]) {
    if (Math.abs(v) < 1e-9) {
      if (p < min || p > max) {
        return null;
      }
    } else {
      const a = (min - p) / v;
      const b = (max - p) / v;
      lo = Math.max(lo, Math.min(a, b));
      hi = Math.min(hi, Math.max(a, b));
      if (lo > hi) {
        return null;
      }
    }
  }
  return lo;
}
export function segmentCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const ox = x0 - cx;
  const oy = y0 - cy;
  const a = dx * dx + dy * dy;
  if (ox * ox + oy * oy <= r * r) {
    return 0;
  }
  const b = 2 * (ox * dx + oy * dy);
  const c = ox * ox + oy * oy - r * r;
  const disc = b * b - 4 * a * c;
  if (disc < 0 || !a) {
    return null;
  }
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t >= 0 && t <= 1 ? t : null;
}
export function attackBox(a, range, low = -0.7, high = 0.7) {
  const middle = a.y + 0.9;
  return {
    left: a.x + (a.dir > 0 ? 0.2 : -range),
    right: a.x + (a.dir > 0 ? range : -0.2),
    bottom: middle + low,
    top: middle + high,
  };
}
export function wallMove(a, x, radius, wall = WALL) {
  if (a.y < wall.top - 0.001 && a.y + 1.8 > wall.bottom) {
    if (a.x <= wall.left && x + radius > wall.left) {
      x = wall.left - radius;
    }
    if (a.x >= wall.right && x - radius < wall.right) {
      x = wall.right + radius;
    }
  }
  a.x = clamp(x, radius, 32 - radius);
}

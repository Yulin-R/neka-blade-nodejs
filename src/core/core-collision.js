// 世界单位碰撞工具：受击框、攻击框、线段扫掠和墙体位移。
import { clamp } from './core-math.js';
import { WALL } from '../world/world-defaults.js';
import { convexHull, polygonBoxOverlap } from './core-polygon.js';
import { hammerHeadPolygon } from '../weapons/hammer/hammer-geometry.js';
import { hammerAttackPose } from '../weapons/hammer/hammer-pose.js';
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

// 点到矩形的平方距离，供胶囊与受击框做圆端点距离检测。
function pointBoxDistanceSq(x, y, box) {
  const dx = Math.max(box.left - x, 0, x - box.right);
  const dy = Math.max(box.bottom - y, 0, y - box.top);
  return dx * dx + dy * dy;
}

function pointSegmentDistanceSq(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lengthSq = dx * dx + dy * dy;
  const t = lengthSq ? clamp(((px - x0) * dx + (py - y0) * dy) / lengthSq, 0, 1) : 0;
  const ox = px - (x0 + t * dx);
  const oy = py - (y0 + t * dy);
  return ox * ox + oy * oy;
}

// 胶囊中心线与矩形的精确最短距离，避免膨胀方框的角落假命中。
function capsuleBoxOverlap(x0, y0, x1, y1, box, radius) {
  if (segmentBox(x0, y0, x1, y1, box) !== null) return true;
  if (
    Math.min(pointBoxDistanceSq(x0, y0, box), pointBoxDistanceSq(x1, y1, box)) <=
    radius * radius
  ) {
    return true;
  }
  for (const [x, y] of [
    [box.left, box.bottom],
    [box.left, box.top],
    [box.right, box.bottom],
    [box.right, box.top],
  ]) {
    if (pointSegmentDistanceSq(x, y, x0, y0, x1, y1) <= radius * radius) return true;
  }
  return false;
}

function interpolatePoint(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function interpolateActor(actor, previousActor, t) {
  const old = previousActor || actor;
  return { x: old.x + (actor.x - old.x) * t, y: old.y + (actor.y - old.y) * t };
}

function unionBox(a, b) {
  return {
    left: Math.min(a.left, b.left),
    right: Math.max(a.right, b.right),
    bottom: Math.min(a.bottom, b.bottom),
    top: Math.max(a.top, b.top),
  };
}

function intersectBox(a, b) {
  const box = {
    left: Math.max(a.left, b.left),
    right: Math.min(a.right, b.right),
    bottom: Math.max(a.bottom, b.bottom),
    top: Math.min(a.top, b.top),
  };
  return box.left <= box.right && box.bottom <= box.top ? box : null;
}

// 当前与上一帧攻击框取并集，容纳本帧踏步或位移。
export function meleeAttackEnvelope(actor, move, action, previousActor = null) {
  const current = attackBox({ ...actor, dir: action.dir }, move.range, move.low, move.high);
  if (!previousActor) return current;
  const previous = attackBox(
    { ...previousActor, dir: action.dir },
    move.range,
    move.low,
    move.high,
  );
  return unionBox(current, previous);
}

// 计算单帧姿态中心线；轨迹参数受当前招式距离与高度范围约束。
function meleeProfile(actor, move, action, phase) {
  const dir = action.dir >= 0 ? 1 : -1;
  const anchor = { x: actor.x + dir * 0.2, y: actor.y + 0.9 };
  const range = move.range;
  const low = move.low ?? -0.7;
  const high = move.high ?? 0.7;

  if (move.hitShape === 'thrust') {
    const extension = 0.7 + 0.3 * phase;
    const y = anchor.y + (move.hitY ?? -0.15);
    return {
      shape: 'thrust',
      anchor: { x: anchor.x, y },
      tip: { x: actor.x + dir * range * extension, y },
      thickness: move.thickness ?? 0.08,
    };
  }

  if (move.hitShape === 'slam') {
    const x = actor.x + dir * range * (0.2 + 0.8 * phase);
    const y = actor.y + 0.9 + high - (high - low) * phase;
    return {
      shape: 'slam',
      anchor: { x, y },
      tip: { x, y },
      thickness: move.thickness ?? 0.4,
    };
  }

  const from = move.swingFrom ?? 0.85;
  const to = move.swingTo ?? -0.65;
  const angle = from + (to - from) * phase;
  return {
    shape: 'slash',
    anchor,
    tip: { x: anchor.x + dir * Math.cos(angle) * range, y: anchor.y + Math.sin(angle) * range },
    thickness: move.thickness ?? 0.11,
  };
}

// A hammer sweeps its visible head silhouette, rather than an unrelated circular proxy.
export function meleeSweepPolygons(actor, move, action, previousActor = null) {
  if (move.hitShape !== 'hammer') return [];
  const previous = previousActor || actor;
  const firstFrame = Math.max(0, action.t - 1);
  const before = hammerHeadPolygon(previous, move, action, firstFrame);
  const after = hammerHeadPolygon(actor, move, action);
  const movement = Math.hypot(actor.x - previous.x, actor.y - previous.y);
  // Bound by angular arc length too, so rapid rotations are not undersampled.
  const firstPose = hammerAttackPose(action, move, firstFrame);
  const lastPose = hammerAttackPose(action, move);
  const arc = Math.abs(lastPose.sword + lastPose.lean - firstPose.sword - firstPose.lean) * 2.2;
  const span = Math.max(...before.map((p, i) => Math.hypot(after[i].x - p.x, after[i].y - p.y)));
  const count = Math.max(1, Math.ceil((Math.max(arc, span) + movement) / 0.04));
  const swept = [];
  let old = before;
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    const next = hammerHeadPolygon(
      interpolateActor(actor, previous, t),
      move,
      action,
      firstFrame + t,
    );
    swept.push(convexHull([...old, ...next]));
    old = next;
  }
  return swept;
}

function polygonSegments(polygon) {
  return polygon.map((point, i) => {
    const next = polygon[(i + 1) % polygon.length];
    return { x0: point.x, y0: point.y, x1: next.x, y1: next.y, radius: 0 };
  });
}

// 暴露单一姿态线段，用于几何预览和离线调试。
export function meleeSegments(actor, move, action, phase = 1) {
  if (move.hitShape === 'hammer') {
    return polygonSegments(
      hammerHeadPolygon(actor, move, action, move.start - 1 + move.active * clamp(phase, 0, 1)),
    );
  }
  const profile = meleeProfile(actor, move, action, clamp(phase, 0, 1));
  return [
    {
      x0: profile.anchor.x,
      y0: profile.anchor.y,
      x1: profile.tip.x,
      y1: profile.tip.y,
      radius: profile.thickness,
    },
  ];
}

// 由前一逻辑帧到当前逻辑帧生成扫掠胶囊，覆盖踏步和移动造成的位移。
export function meleeSweepSegments(actor, move, action, previousActor = null) {
  if (move.hitShape === 'hammer') {
    return meleeSweepPolygons(actor, move, action, previousActor).flatMap(polygonSegments);
  }
  const active = Math.max(1, move.active);
  const phaseStart = clamp((action.t - move.start) / active, 0, 1);
  const phaseEnd = clamp((action.t - move.start + 1) / active, 0, 1);
  const oldActor = previousActor || actor;
  const oldProfile = meleeProfile(oldActor, move, action, phaseStart);
  const newProfile = meleeProfile(actor, move, action, phaseEnd);
  const span = Math.max(
    Math.hypot(newProfile.tip.x - oldProfile.tip.x, newProfile.tip.y - oldProfile.tip.y),
    Math.hypot(
      newProfile.anchor.x - oldProfile.anchor.x,
      newProfile.anchor.y - oldProfile.anchor.y,
    ),
  );
  const count = Math.max(1, Math.ceil(span / 0.1));
  const samples = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const frameActor = interpolateActor(actor, oldActor, t);
    const phase = phaseStart + (phaseEnd - phaseStart) * t;
    return meleeProfile(frameActor, move, action, phase);
  });
  const radius = Math.max(oldProfile.thickness, newProfile.thickness);
  const swept = [];

  if (newProfile.shape === 'slam') {
    for (let i = 1; i < samples.length; i++) {
      swept.push({
        x0: samples[i - 1].anchor.x,
        y0: samples[i - 1].anchor.y,
        x1: samples[i].anchor.x,
        y1: samples[i].anchor.y,
        radius,
      });
    }
    return swept.length
      ? swept
      : [
          {
            x0: newProfile.anchor.x,
            y0: newProfile.anchor.y,
            x1: newProfile.tip.x,
            y1: newProfile.tip.y,
            radius,
          },
        ];
  }

  // 挥砍与直刺均检查整段武器，再扫过刃根、刃身和剑尖轨迹。
  for (const profile of samples) {
    swept.push({
      x0: profile.anchor.x,
      y0: profile.anchor.y,
      x1: profile.tip.x,
      y1: profile.tip.y,
      radius,
    });
  }
  for (let part = 0; part <= 4; part++) {
    const along = part / 4;
    for (let i = 1; i < samples.length; i++) {
      const from = interpolatePoint(samples[i - 1].anchor, samples[i - 1].tip, along);
      const to = interpolatePoint(samples[i].anchor, samples[i].tip, along);
      swept.push({ x0: from.x, y0: from.y, x1: to.x, y1: to.y, radius });
    }
  }
  return swept;
}

// 按招式形状检测近战接触，胶囊扫掠覆盖刀刃、剑尖及锤头的上一帧运动。
export function meleeShapeOverlap(actor, move, action, targetBox, previousActor = null) {
  const boundedTarget = intersectBox(
    targetBox,
    meleeAttackEnvelope(actor, move, action, previousActor),
  );
  if (!boundedTarget) return false;
  if (move.hitShape === 'hammer') {
    return meleeSweepPolygons(actor, move, action, previousActor).some((polygon) =>
      polygonBoxOverlap(polygon, boundedTarget),
    );
  }
  return meleeSweepSegments(actor, move, action, previousActor).some((segment) =>
    capsuleBoxOverlap(
      segment.x0,
      segment.y0,
      segment.x1,
      segment.y1,
      boundedTarget,
      segment.radius,
    ),
  );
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

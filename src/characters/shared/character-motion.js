// 从模拟状态生成跑跳、抬手、攻击和翻滚姿态；读取专属武器参数，不改写战斗。
import { motionFor } from '../../weapons/shared/weapon-motion.js';
import { movesFor, shotAim } from '../../weapons/weapons-index.js';
import { clamp, mix, ease } from '../../rendering/render-math.js';
import { applyRapierThrust } from '../../weapons/rapier/rapier-pose.js';
import { hammerAttackPose } from '../../weapons/hammer/hammer-pose.js';
// Pose time follows the simulation action, so hitstop and pause freeze the blade.
// 使用动作时钟计算纯表现姿态，暂停和停顿时自然冻结。
export function heroPose(p, frame) {
  const motion = motionFor(p.weapon);
  const { rapier, twoHanded, rest } = motion;
  const speed = Math.min(1, Math.abs(p.vx || 0) / 7);
  const phase = p.x * 4.6 * p.dir;
  const step = Math.sin(phase);
  const ranged = motion.drawString !== undefined;
  const ray = ranged ? shotAim(p) : null;
  const pitch = ray ? -Math.atan2(ray.dy, Math.abs(ray.dx)) : 0;
  const pose = {
    bodyX: 0,
    bodyY: Math.sin(frame / 22) * 0.45,
    lean: 0,
    head: 0,
    frontFootX: 3,
    frontFootY: 0,
    backFootX: -3,
    backFootY: -1,
    handX: 8,
    handY: -14,
    backHandX: -7,
    backHandY: -12,
    sword: rest,
    cape: Math.sin(frame / 14),
    swing: false,
    roll: 0,
    tuck: 0,
    weapon: p.weapon || 'blade',
    character: p.character || 'wanderer',
    facing: p.dir || 1,
  };
  if (p.grounded && speed > 0.08) {
    Object.assign(pose, {
      bodyY: -Math.abs(Math.cos(phase)) * 1.4 * speed,
      lean: 0.15 * Math.sign(p.vx) * p.dir * speed,
      frontFootX: 3 + step * 7 * speed,
      frontFootY: -Math.max(0, Math.cos(phase)) * 5 * speed,
      backFootX: -3 - step * 7 * speed,
      backFootY: -Math.max(0, -Math.cos(phase)) * 5 * speed,
      handX: 8 - step * 3 * speed,
      handY: -14 + step * 2 * speed,
      backHandX: -7 + step * 5 * speed,
      backHandY: -13 - step * 2 * speed,
      cape: 3 * speed + Math.sin(phase - 0.8) * 2 * speed,
      sword: 0.25 + step * 0.12 * speed,
    });
  } else if (p.grounded === false) {
    const rising = p.vy > 0;
    Object.assign(pose, {
      bodyY: 0,
      lean: rising ? 0.1 : -0.08,
      head: rising ? -0.06 : 0.08,
      frontFootX: rising ? 7 : 5,
      frontFootY: rising ? -7 : -1,
      backFootX: -5,
      backFootY: rising ? -1 : -5,
      handX: 9,
      handY: rising ? -18 : -15,
      backHandX: -9,
      backHandY: rising ? -18 : -13,
      sword: rising ? -0.25 : 0.45,
      cape: rising ? 4 : -2,
    });
  }
  if (twoHanded) {
    pose.sword = rest;
    pose.backHandX = pose.handX - 6;
    pose.backHandY = pose.handY + 3;
  }
  if (rapier) {
    pose.sword = rest;
    pose.handY = -18;
    pose.backHandX = -9;
    pose.backHandY = -14;
  }
  if (ranged) {
    pose.handX = 4 + Math.cos(pitch) * 8;
    pose.handY = -17 + Math.sin(pitch) * 8;
    pose.sword = pitch - pose.lean;
    pose.backHandX = pose.handX - Math.cos(pose.sword) * 8;
    pose.backHandY = pose.handY - Math.sin(pose.sword) * 8;
  }
  const a = p.action;
  const m = a && movesFor(p.weapon)[a.kind];
  if (!m) {
    if (p.castTime > 0) {
      const cast = Math.sin((p.castTime / 16) * Math.PI);
      pose.handY -= 10 * cast;
      pose.backHandX = 2;
      pose.backHandY = -20;
      pose.lean = -0.1 * cast;
      pose.cast = cast;
    }
    return pose;
  }
  if (m.projectile) {
    const draw = clamp(a.t / m.start);
    const release = a.t >= m.start;
    const pull = motion.drawString ? (release ? 2 : 2 + 7 * draw) : 6;
    pose.lean = release ? 0.1 : -0.08 * draw;
    pose.sword = pitch - pose.lean;
    pose.backHandX = pose.handX - Math.cos(pose.sword) * pull;
    pose.backHandY = pose.handY - Math.sin(pose.sword) * pull;
    pose.cast = !release ? draw : 0;
  } else if (m.thrust) {
    applyRapierThrust(pose, p, a, m, rest);
  } else if (m.range && p.weapon === 'hammer') {
    Object.assign(pose, hammerAttackPose(a, m));
    if (p.grounded) {
      Object.assign(pose, { frontFootX: 6, frontFootY: 0, backFootX: -6, backFootY: 0 });
    }
  } else if (m.range) {
    const t = a.t;
    const raised = motion.raised;
    const down = a.kind === 'heavy' ? motion.heavyDown : motion.down;
    const reach =
      a.kind === 'heavy'
        ? (motion.heavyReach ?? motion.reach)
        : a.kind === 'light2'
          ? (motion.secondReach ?? motion.reach)
          : motion.reach;
    let wind = 0;
    let cut = 0;
    let recover = 0;
    if (t < m.start) {
      wind = ease(t / Math.max(1, m.start - 1));
    } else {
      wind = 1;
      cut = 1 - (1 - clamp((t - m.start + 1) / m.active)) ** 3;
      recover = ease((t - (m.start + m.active)) / (m.end - m.start - m.active - 1));
    }
    pose.swing = t >= m.start && t < m.start + m.active;
    pose.sword = t < m.start ? mix(rest, raised, wind) : mix(mix(raised, down, cut), rest, recover);
    pose.handX = t < m.start ? mix(8, 0, wind) : mix(mix(0, reach, cut), 8, recover);
    pose.handY =
      t < m.start
        ? mix(-14, twoHanded ? -30 : -25, wind)
        : mix(
            mix(twoHanded ? -30 : -25, twoHanded ? -28 : a.kind === 'heavy' ? -24 : -21, cut),
            -14,
            recover,
          );
    pose.lean = t < m.start ? mix(0, -0.16, wind) : mix(mix(-0.16, 0.12, cut), 0, recover);
    pose.bodyY = t < m.start ? -wind : mix(mix(-1, 1, cut), 0, recover);
    pose.bodyX = t < m.start ? -wind : mix(cut * 1.5, 0, recover);
    pose.head = -pose.lean * 0.45;
    pose.cape = 2 + cut * 3 - recover * 3;
    pose.backHandX = rapier ? -9 : twoHanded || a.kind === 'heavy' ? pose.handX - 3 : -7;
    pose.backHandY = rapier
      ? -14
      : twoHanded || a.kind === 'heavy'
        ? pose.handY + 2
        : -13 + cut * 3;
    if (p.grounded) {
      pose.frontFootX = 6;
      pose.frontFootY = 0;
      pose.backFootX = -6;
      pose.backFootY = 0;
    }
  } else if (a.kind === 'parry') {
    const recover = ease((a.t - 8) / Math.max(1, (a.finish ?? m.end) - 9));
    pose.handX = mix(10, 8, recover);
    pose.handY = mix(-19, -14, recover);
    pose.sword = mix(-1.2, 0.65, recover);
    pose.lean = -0.1 * (1 - recover);
    pose.backHandX = mix(1, -7, recover);
    pose.backHandY = mix(-16, -12, recover);
    pose.bodyY = 1 - recover;
  } else if (a.kind === 'dodge') {
    const tuck = clamp(a.t / 3) * clamp((m.end - 1 - a.t) / 3);
    pose.roll = Math.PI * 2 * ease(a.t / (m.end - 1));
    pose.tuck = tuck;
    pose.bodyY = 0;
    pose.lean = 0;
    pose.frontFootX = mix(3, 5, tuck);
    pose.frontFootY = -5 * tuck;
    pose.backFootX = mix(-3, -5, tuck);
    pose.backFootY = mix(-1, -6, tuck);
    pose.handX = mix(8, 6, tuck);
    pose.handY = mix(-14, -17, tuck);
    pose.backHandX = mix(-7, -4, tuck);
    pose.backHandY = mix(-12, -16, tuck);
    pose.sword = mix(0.65, -2.5, tuck);
    pose.cape = 3;
  } else if (a.kind === 'hurt') {
    const recover = 1 - ease(a.t / (m.end - 1));
    pose.bodyY = 2 * recover;
    pose.head = -0.12 * recover;
    pose.handX = mix(8, 5, recover);
    pose.handY = mix(-14, -17, recover);
    pose.sword = mix(0.65, 0.3, recover);
    pose.backHandX = mix(-7, -9, recover);
    pose.cape = mix(pose.cape, -2, recover);
  }
  return pose;
}

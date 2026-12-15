// 通用近战追近、远程锁定与发射；局部控制分别修正移动和动作速度。
import { segmentBox, wallMove } from '../../core/core-collision.js';
// 锁定前追踪玩家，跨过发射帧时仅发射一轮。
export function rangedAttack(g, e, p, cfg, rate, previous) {
  const lock = cfg.aimLock;
  if (e.t < lock) {
    e.aim = { x: p.x, y: p.y + 0.9 };
    e.dir = p.x < e.x ? -1 : 1;
  }
  if (previous < lock && e.t >= lock) {
    g.emit('aim-lock', e.x, e.y + 1);
  }
  if (previous < cfg.start && e.t >= cfg.start) {
    const dx = e.aim.x - e.x;
    const dy = e.aim.y - (e.y + 1.1);
    const angle = Math.atan2(dy, dx);
    for (const spread of cfg.spreads) {
      g.projectiles.push({
        id: e.attackId,
        source: e.id,
        visual: cfg.projectileVisual,
        owner: 'enemy',
        x: e.x,
        y: e.y + 1.1,
        vx: Math.cos(angle + spread) * cfg.projectileSpeed,
        vy: Math.sin(angle + spread) * cfg.projectileSpeed,
        life: cfg.projectileLife,
      });
    }
    g.emit('shot', e.x, e.y + 1);
  }
}
// 检查远程感知范围、初始延迟与墙体视线。
export function rangedCandidate(g, e, p, cfg) {
  return (
    g.enemyClock >= e.initial &&
    Math.hypot(p.x - e.x, Math.abs(p.y - e.y)) <= 28 &&
    segmentBox(e.x, e.y + 1.1, p.x, p.y + 0.9, g.wall) === null
  );
}
// 近战转身、追近与攻击距离判断，移动独立接受控制。
export function meleeCandidate(g, e, p, cfg, rate, turnDelay = 0) {
  const dx = p.x - e.x;
  const dy = Math.abs(p.y - e.y);
  const dir = dx < 0 ? -1 : 1;
  if (
    dy < 1.5 &&
    (Math.abs(dx) <= cfg.alert || e.alerted) &&
    segmentBox(e.x, e.y + 0.9, p.x, p.y + 0.9, g.wall) === null
  ) {
    if (e.dir !== dir) {
      if (turnDelay) {
        e.turn += rate;
        if (e.turn >= turnDelay) {
          e.dir = dir;
          e.turn = 0;
        }
      } else {
        e.dir = dir;
      }
    } else {
      e.turn = 0;
    }
    if (
      Math.abs(dx) <= cfg.distance &&
      e.dir === dir &&
      segmentBox(e.x, e.y + 0.9, p.x, p.y + 0.9, g.wall) === null
    ) {
      return true;
    }
    wallMove(
      e,
      e.x + (e.dir * cfg.speed * (e.elite ? 1.25 : 1) * g.enemyMovementRate(e, rate)) / 60,
      e.kind === 'boar' ? 0.75 : 0.4,
      g.wall,
    );
  }
  return false;
}

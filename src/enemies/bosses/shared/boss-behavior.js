// 首领待机、锁向、突进、符箭、落雷与收招；领域和移动减速分别参与。
import { clamp } from '../../../core/core-math.js';
import { wallMove } from '../../../core/core-collision.js';
// 推进锁定、攻击、落雷及核心暴露时钟。
export function updateBossBehavior(rate, profile, cycle) {
  const b = this.boss;
  const p = this.player;
  if (!b.alive || !b.ai) {
    return;
  }
  if (b.state === 'exposed') {
    b.stun = Math.max(0, b.stun - rate);
    if (!b.stun) {
      b.seals = 0;
      b.state = 'idle';
      b.t = 0;
      b.rangedHeavyHitGroups = new Set();
      this.emit('core-close', b.x, b.y + 2);
    }
    return;
  }
  // 星域减慢攻击与追近，不延长核心暴露窗口。
  rate = this.enemyActionRate(b, rate);
  if (b.state === 'idle') {
    b.t += rate;
    b.dir = p.x < b.x ? -1 : 1;
    if (Math.abs(p.x - b.x) > 3) {
      wallMove(
        b,
        b.x + (b.dir * profile.moveSpeed * this.enemyMovementRate(b, rate)) / 60,
        0.6,
        this.wall,
      );
    }
    if (b.t >= profile.idle) {
      this.startBossMove(cycle[b.cycle++ % cycle.length]);
    }
    return;
  }
  const previous = b.t;
  const m = b.move;
  b.t += rate;
  if (b.t < m.lock) {
    b.dir = p.x < b.x ? -1 : 1;
    b.aim = { x: p.x, y: p.y + 0.9 };
    b.zones = profile.doubleDoom ? [p.x, clamp(p.x + (p.x < 16 ? 5 : -5), 2, 30)] : [p.x];
  }
  if (previous < m.lock && b.t >= m.lock) {
    this.emit('aim-lock', b.x, b.y + 2, m.name);
  }
  if (m.kind === 'rush' && this.enemyActive(b)) {
    wallMove(b, b.x + (b.dir * 14 * this.enemyMovementRate(b, rate)) / 60, 0.6, this.wall);
  }
  if (m.kind === 'sigil' && previous < m.start && b.t >= m.start) {
    const dx = b.aim.x - b.x;
    const dy = b.aim.y - (b.y + 1.3);
    const len = Math.hypot(dx, dy) || 1;
    this.projectiles.push({
      id: b.attackId,
      source: b.id,
      owner: 'enemy',
      x: b.x,
      y: b.y + 1.3,
      vx: (dx / len) * profile.projectileSpeed,
      vy: (dy / len) * profile.projectileSpeed,
      life: 180,
    });
    this.emit('shot', b.x, b.y + 1.3);
  }
  if (previous < m.start && b.t >= m.start && m.kind === 'doom') {
    this.emit('thunder', b.zones[0], 3);
  }
  if (b.t >= m.end) {
    b.state = 'idle';
    b.t = 0;
    b.zones = [];
  }
}

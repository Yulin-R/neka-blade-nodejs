// 招架与有效闪避去重、防御专注收益，以及反弹弹体和首领共鸣。
import { clamp } from '../core/core-math.js';
import { segmentBox, segmentCircle, attackBox } from '../core/core-collision.js';
import { ENEMY } from '../enemies/enemies-index.js';
export const methods = {
  // 对同一攻击只结算一次成功防御与专注收益。
  defend(id, kind) {
    if (this.defended.has(id)) {
      return false;
    }
    this.defended.add(id);
    const gain = 15 + (kind === 'parry' ? this.build.parryBonus : 0);
    this.gain(gain);
    if (kind === 'parry') {
      this.log.parries.success++;
      const a = this.player.action;
      a.success = true;
      a.finish = a.t + 6;
      this.emit('parry', this.player.x, this.player.y + 1, String(gain));
      this.applyParryPassive();
    } else {
      this.log.dodges++;
      this.emit('evade', this.player.x, this.player.y + 1, String(gain));
    }
    return true;
  },
  // 依朝向和有效窗处理弹体反弹或近战失衡。
  resolveParry() {
    const p = this.player;
    const a = p.action;
    if (a?.kind !== 'parry' || !this.active(a) || a.success) {
      return;
    }
    for (const shot of this.projectiles) {
      if (shot.owner !== 'enemy' || shot.remove) {
        continue;
      }
      const t = segmentCircle(
        shot.px,
        shot.py,
        shot.x,
        shot.y,
        p.x,
        p.y + 0.9,
        this.moves.parry.radius,
      );
      if (t === null || (shot.wall !== null && shot.wall < t)) {
        continue;
      }
      const x = shot.px + (shot.x - shot.px) * t;
      const y = shot.py + (shot.y - shot.py) * t;
      if ((x - p.x) * a.dir < -0.001) {
        continue;
      }
      if (!this.defend(shot.id, 'parry')) {
        continue;
      }
      shot.x = x;
      shot.y = y;
      shot.owner = 'player';
      shot.kind = 'reflect';
      shot.wall = null;
      const source = this.enemies.find((e) => e.id === shot.source && e.alive);
      const dx = source ? source.x - x : -shot.vx;
      const dy = source ? source.y + 0.9 - y : -shot.vy;
      const len = Math.hypot(dx, dy) || 1;
      shot.vx = (dx / len) * 18;
      shot.vy = (dy / len) * 18;
      shot.life = 150;
      return;
    }
    for (const e of this.enemies) {
      if (!this.enemyActive(e)) {
        continue;
      }
      const box = attackBox(e, e.kind === 'boss' ? e.move.range : ENEMY[e.kind].range);
      const centerY = p.y + 0.9;
      const nearestX = clamp(p.x, box.left, box.right);
      const nearestY = clamp(centerY, box.bottom, box.top);
      const front = a.dir > 0 ? box.right >= p.x : box.left <= p.x;
      if (
        front &&
        Math.hypot(nearestX - p.x, nearestY - centerY) <= this.moves.parry.radius &&
        segmentBox(p.x, centerY, e.x, e.y + 0.9, this.wall) === null
      ) {
        if (this.defend(e.attackId, 'parry')) {
          if (e.kind === 'boss') {
            e.state = 'idle';
            e.t = -30;
            this.resonate(e);
          } else {
            this.stagger(e, e.kind === 'shield' ? 54 : 36);
          }
        }
        return;
      }
    }
  },
};

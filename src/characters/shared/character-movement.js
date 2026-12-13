// 玩家移动加速、疾风步、翻滚、重击踏步、重力、平台落地和身体阻挡。
import { approach } from '../../core/core-math.js';
import { overlap, hurtbox, wallMove } from '../../core/core-collision.js';
export const methods = {
  // 计算横向速度、冲刺碰撞及垂直落地。
  movePlayer(move) {
    const p = this.player;
    const a = p.action;
    const oldY = p.y;
    if (
      move &&
      !p.dash &&
      !p.aimTarget &&
      (!a ||
        (this.moves[a.kind].range && a.t >= this.moves[a.kind].start + this.moves[a.kind].active))
    ) {
      p.dir = Math.sign(move);
    }
    const dash = p.dash;
    if (dash) {
      // 疾风步锁定施放朝向，以五倍基础行走速度前进；最后一帧截断到剩余距离。
      p.dir = dash.dir;
      p.vx = dash.dir * Math.min(dash.speed, dash.remaining * 60);
    } else if (a?.kind === 'dodge') {
      p.vx = 14 * a.dir;
    } else if (a?.kind === 'heavy' && this.active(a) && this.moves.heavy.step) {
      p.vx = this.moves.heavy.step * a.dir;
    } else if (a?.kind === 'hurt') {
      p.vx = approach(p.vx, 0, 80 / 60);
    } else {
      const factor = a?.kind === 'heavy' ? 0.2 : a ? 0.6 : 1;
      const target = move * 7 * factor * this.build.speed;
      p.vx = approach(
        p.vx,
        target,
        (!move || Math.sign(target) !== Math.sign(p.vx) ? 80 : 60) / 60,
      );
    }
    if (dash) {
      const oldX = p.x;
      const wanted = p.x + p.vx / 60;
      const allowed = this.dashEndX(wanted);
      wallMove(p, allowed, 0.35, this.wall);
      dash.remaining -= Math.abs(p.x - oldX);
      if (Math.abs(p.x - wanted) > 1e-6 || dash.remaining <= 1e-6) {
        p.dash = null;
        p.vx = 0;
      }
    } else {
      wallMove(p, p.x + p.vx / 60, 0.35, this.wall);
    }
    p.vy -= 24 / 60;
    let next = p.y + p.vy / 60;
    p.grounded = false;
    const surfaces = [
      { left: 0, right: 32, y: 1 },
      ...this.platforms.filter(() => !p.drop),
      { left: this.wall.left, right: this.wall.right, y: this.wall.top },
    ].sort((a, b) => b.y - a.y);
    if (p.vy <= 0) {
      for (const s of surfaces) {
        if (p.x + 0.35 > s.left && p.x - 0.35 < s.right && oldY >= s.y - 0.001 && next <= s.y) {
          next = s.y;
          p.vy = 0;
          p.grounded = true;
          break;
        }
      }
    }
    p.y = next;
    if (p.grounded) {
      p.coyote = 6;
    } else {
      p.coyote = Math.max(0, p.coyote - 1);
    }
  },
  // 根据双方身体宽度阻止重叠，普通翻滚允许穿过敌人。
  separateBodies() {
    const p = this.player;
    if (p.action?.kind === 'dodge') {
      return;
    }
    for (const e of this.enemies) {
      if (e.alive) {
        const distance = e.kind === 'boss' ? 1.45 : e.kind === 'boar' ? 1.1 : 0.75;
        const sameHeight =
          e.kind === 'boss' ? overlap(hurtbox(p, 0.35), hurtbox(e)) : Math.abs(e.y - p.y) < 1.7;
        if (sameHeight && Math.abs(e.x - p.x) < distance) {
          const dir = p.x < e.x ? -1 : 1;
          wallMove(p, e.x + dir * distance, 0.35, this.wall);
        }
      }
    }
  },
};

// 创建弹体及逐帧扫掠；技能可携带破盾标记，武器法杖同轮命中共用记录。
import { segmentBox } from '../core/core-collision.js';
import { shotAim } from '../weapons/weapons-index.js';
export const methods = {
  // 从统一瞄准原点创建一轮弹体，并附带来源和命中特征。
  fire(
    power,
    kind,
    angles = [0],
    speed = 20,
    pierce = 0,
    source = this.options.weapon,
    life = 120,
    traits = null,
  ) {
    const p = this.player;
    const aim = shotAim(p);
    const groupHits = new Set();
    for (const spread of angles) {
      const angle = Math.atan2(aim.dy, aim.dx) + spread;
      this.projectiles.push({
        id: this.id(),
        source,
        owner: 'player',
        kind,
        power,
        traits,
        x: aim.x,
        y: aim.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        pierce,
        hitIds: source === 'staff' ? groupHits : new Set(),
      });
    }
    this.emit('shot', p.x, p.y + 1, source);
  },
  // 保存上一帧位置并推进弹体，用线段检查高速碰撞。
  moveProjectiles(rate) {
    for (const a of this.projectiles) {
      a.px = a.x;
      a.py = a.y;
      const speed = a.owner === 'player' ? 1 : rate;
      a.x += (a.vx * speed) / 60;
      a.y += (a.vy * speed) / 60;
      a.life -= speed;
      a.wall = segmentBox(a.px, a.py, a.x, a.y, this.wall, 0.1);
      a.remove = a.life <= 0;
      a.outside = a.x < 0 || a.x > 32 || a.y < 1 || a.y > 18;
    }
  },
};

// 启动首领招式并建立锁定目标，之后派发到对应首领循环。
import { bossFor } from '../../enemies-index.js';
export const methods = {
  // 创建首领招式、攻击编号和初始锁定点。
  startBossMove(kind) {
    const b = this.boss;
    const p = this.player;
    b.move = bossFor(b).attacks[kind];
    b.state = 'attack';
    b.t = 0;
    b.attackId = this.id();
    b.dir = p.x < b.x ? -1 : 1;
    b.aim = { x: p.x, y: p.y + 0.9 };
    b.zones = [p.x];
    this.emit(kind === 'doom' ? 'lethal-warning' : 'warning', b.x, b.y + 3, b.move.name);
  },
  updateBoss(rate) {
    bossFor(this.boss).updateBoss(this, rate);
  },
};

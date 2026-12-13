// 苔甲兽独立AI入口；共享感知和调度保留在shared目录。
import { meleeCandidate } from '../../shared/enemy-behavior.js';
import { wallMove } from '../../../core/core-collision.js';
export const enemyAI = {
  updateAttack(g, e, p, cfg, rate) {
    if (e.t >= cfg.start && e.t < cfg.start + cfg.active) {
      wallMove(
        e,
        e.x + (e.dir * cfg.chargeSpeed * g.enemyMovementRate(e, rate)) / 60,
        0.75,
        g.wall,
      );
    }
  },
  consider(g, e, p, cfg, rate) {
    return meleeCandidate(g, e, p, cfg, rate);
  },
};

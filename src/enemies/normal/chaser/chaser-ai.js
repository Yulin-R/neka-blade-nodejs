// 追击者独立AI入口；共享感知和调度保留在shared目录。
import { meleeCandidate } from '../../shared/enemy-behavior.js';
export const enemyAI = {
  updateAttack(g, e, p, cfg, rate) {
    if (e.t < cfg.start - 9) {
      e.dir = p.x < e.x ? -1 : 1;
    }
  },
  consider(g, e, p, cfg, rate) {
    return meleeCandidate(g, e, p, cfg, rate);
  },
};

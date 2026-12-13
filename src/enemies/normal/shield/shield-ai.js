// 盾卫独立AI入口；共享感知和调度保留在shared目录。
import { meleeCandidate } from '../../shared/enemy-behavior.js';
export const enemyAI = {
  updateAttack() {},
  consider(g, e, p, cfg, rate) {
    return meleeCandidate(g, e, p, cfg, rate, 12);
  },
};

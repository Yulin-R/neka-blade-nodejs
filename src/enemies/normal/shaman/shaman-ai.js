// 孢灯术士独立AI入口；共享感知和调度保留在shared目录。
import { rangedAttack, rangedCandidate } from '../../shared/enemy-behavior.js';
export const enemyAI = {
  updateAttack(g, e, p, cfg, rate, previous) {
    rangedAttack(g, e, p, cfg, rate, previous);
  },
  consider(g, e, p, cfg, rate) {
    return rangedCandidate(g, e, p, cfg);
  },
};

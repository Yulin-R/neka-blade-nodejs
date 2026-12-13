// 古树王庭独立AI入口；共享感知和调度保留在shared目录。
import { updateBossBehavior } from '../shared/boss-behavior.js';
import { bossData } from './ancient-tree-data.js';
import { attacks, attackCycle } from './ancient-tree-attacks.js';
// 进入对应首领的独立AI。
export function updateBoss(g, rate) {
  updateBossBehavior.call(g, rate, bossData, attackCycle);
}
export { attacks };

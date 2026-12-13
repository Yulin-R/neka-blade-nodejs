// 根据怪物种类或首领类型派发外观与预警绘制。
import { drawEnemy as chaser } from '../normal/chaser/chaser-visual.js';
import { drawEnemy as archer } from '../normal/archer/archer-visual.js';
import { drawEnemy as shield } from '../normal/shield/shield-visual.js';
import { drawEnemy as lancer } from '../normal/lancer/lancer-visual.js';
import { drawEnemy as boar } from '../normal/boar/boar-visual.js';
import { drawEnemy as shaman } from '../normal/shaman/shaman-visual.js';
import * as stele from '../bosses/stele-guardian/stele-guardian-visual.js';
import * as ancient from '../bosses/ancient-tree/ancient-tree-visual.js';
const draws = { chaser, archer, shield, lancer, boar, shaman };
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, kind, pose) {
  (draws[kind] || draws.chaser)(c, pose);
}
// 使用对应首领的配色与姿态绘制。
export function drawBoss(g, b, frame) {
  (b.final ? ancient : stele).drawBoss.call(this, g, b, frame);
}
// 绘制首领当前技能的预警范围。
export function drawBossTelegraph(g) {
  (g.boss.final ? ancient : stele).drawBossTelegraph.call(this, g);
}

// 古树王庭的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawBoss as drawSharedBoss } from '../shared/boss-visual.js';
export { drawBossTelegraph } from '../shared/boss-telegraph.js';
const profile = { final: true, wood: '#725a66', light: '#ba9b89', glow: '#f3b2c9' };
// 使用对应首领的配色与姿态绘制。
export function drawBoss(g, b, frame) {
  drawSharedBoss.call(this, g, b, frame, profile);
}

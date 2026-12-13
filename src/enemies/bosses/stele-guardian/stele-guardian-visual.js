// 断碑守卫的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawBoss as drawSharedBoss } from '../shared/boss-visual.js';
export { drawBossTelegraph } from '../shared/boss-telegraph.js';
const profile = { final: false, wood: '#7a8a91', light: '#bdc9bc', glow: '#91eee4' };
// 使用对应首领的配色与姿态绘制。
export function drawBoss(g, b, frame) {
  drawSharedBoss.call(this, g, b, frame, profile);
}

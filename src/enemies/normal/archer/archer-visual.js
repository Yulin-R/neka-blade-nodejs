// 弩手的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawHumanoidBody } from '../../shared/enemy-humanoid.js';
import { rect, OUTLINE } from '../../shared/enemy-visual-tools.js';
const style = { golem: false, archer: true, blue: '#bf7953', shade: '#774c4a', skin: '#9ac779' };
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, pose = {}) {
  const { action = null, wind = false, active = false, shield = true } = pose;
  const golem = false;
  drawHumanoidBody(c, style, pose);
  rect(c, 7, -18, 12, 3, OUTLINE);
  rect(c, 8, -17, 11, 1, '#dfb176');
  rect(c, 12, -23, 2, 13, OUTLINE);
  rect(c, 12, -21, 1, 9, '#c89868');
  rect(c, 16, -18, 7, 1, '#e3ecce');
}

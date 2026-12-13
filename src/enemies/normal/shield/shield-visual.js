// 盾卫的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawHumanoidBody } from '../../shared/enemy-humanoid.js';
import { rect, OUTLINE } from '../../shared/enemy-visual-tools.js';
const style = { golem: true, archer: false, blue: '#7c9460', shade: '#426848', skin: '#b3c0bd' };
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, pose = {}) {
  const { action = null, wind = false, active = false, shield = true } = pose;
  const golem = true;
  drawHumanoidBody(c, style, pose);
  if (golem && shield) {
    rect(c, 7, -23, 10, 18, OUTLINE);
    rect(c, 8, -22, 8, 16, '#637885');
    rect(c, 8, -22, 8, 2, '#cad3bf');
    rect(c, 8, -20, 2, 12, '#aab6a6');
    rect(c, 11, -17, 3, 7, '#f1c97e');
    rect(c, 9, -15, 7, 2, '#f1c97e');
  }
  c.save();
  c.translate(8, -15);
  const angle =
    action?.kind === 'parry'
      ? -1.2
      : wind || (action?.kind === 'heavy' && action.t < 18)
        ? -2.1
        : active
          ? -0.35
          : 0.75;
  c.rotate(angle);
  rect(c, -2, -1, 4, 3, '#6b4d4b');
  rect(c, 1, -3, 2, 6, '#dcb477');
  rect(c, 3, -1, golem ? 12 : 17, 2, OUTLINE);
  rect(c, 4, -2, golem ? 11 : 16, 2, '#f2eed7');
  rect(c, 4, 0, golem ? 10 : 15, 1, '#9eb8b7');
  c.restore();
}

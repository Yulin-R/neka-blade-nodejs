// 追击者的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawHumanoidBody } from '../../shared/enemy-humanoid.js';
import { rect, OUTLINE } from '../../shared/enemy-visual-tools.js';
const style = { golem: false, archer: false, blue: '#7c9460', shade: '#426848', skin: '#9ac779' };
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, pose = {}) {
  const { action = null, wind = false, active = false, shield = true } = pose;
  const golem = false;
  drawHumanoidBody(c, style, pose);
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

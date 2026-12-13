// 棘枪卫的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { drawHumanoidBody } from '../../shared/enemy-humanoid.js';
import { rect, poly } from '../../shared/enemy-visual-tools.js';
const style = { golem: false, archer: false, blue: '#7c9460', shade: '#426848', skin: '#9ac779' };
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, pose = {}) {
  const { action = null, wind = false, active = false, shield = true } = pose;
  const golem = false;
  drawHumanoidBody(c, style, pose);
  rect(c, -6, -31, 13, 3, '#b89c7b');
  poly(
    c,
    [
      [-4, -31],
      [-5, -37],
      [-1, -35],
      [2, -31],
    ],
    '#e0bb7a',
  );
  if (active) {
    rect(c, 9, -17, 37, 3, '#b7a17d');
    poly(
      c,
      [
        [44, -20],
        [53, -16],
        [44, -13],
      ],
      '#e4edce',
    );
  } else {
    const y = wind ? -24 : -18;
    rect(c, 10, y - 13, 3, 33, '#9b8065');
    poly(
      c,
      [
        [8, y - 12],
        [11, y - 23],
        [15, y - 12],
      ],
      '#d5dfc9',
    );
  }
}

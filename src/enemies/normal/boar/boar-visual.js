// 苔甲兽的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { rect, poly, OUTLINE } from '../../shared/enemy-visual-tools.js';
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, { step = 0, wind = false } = {}) {
  const crouch = wind ? 3 : 0;
  for (const x of [-8, 5]) {
    rect(c, x, -10, 5, 10 + step, OUTLINE);
    rect(c, x + 1, -9, 3, 7, '#746c55');
  }
  poly(
    c,
    [
      [-13, -12],
      [-11, -23],
      [-5, -29],
      [7, -28],
      [13, -20],
      [15, -8],
      [-8, -7],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [-11, -13],
      [-9, -22],
      [-4, -27],
      [6, -26],
      [11, -19],
      [12, -10],
    ],
    '#6c8963',
  );
  for (const [x, y] of [
    [-7, -23],
    [-2, -27],
    [4, -26],
  ]) {
    rect(c, x, y, 5, 3, '#a1c177');
    rect(c, x + 1, y - 2, 3, 2, '#ccda8f');
  }
  rect(c, 6, -20 + crouch, 12, 12, '#79735b');
  rect(c, 13, -16 + crouch, 7, 7, OUTLINE);
  rect(c, 14, -15 + crouch, 5, 4, '#bca580');
  rect(c, 12, -19 + crouch, 3, 2, wind ? '#ffcb8a' : '#f0db9d');
  poly(
    c,
    [
      [13, -9 + crouch],
      [18, -10 + crouch],
      [21, -15 + crouch],
      [20, -6 + crouch],
      [15, -5 + crouch],
    ],
    '#ede2b6',
  );
  return;
}

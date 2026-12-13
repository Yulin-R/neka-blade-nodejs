// 孢灯术士的Canvas像素造型与绘制，模型长度不替代碰撞范围。
import { rect, poly, OUTLINE } from '../../shared/enemy-visual-tools.js';
// 绘制对应普通敌人的专属装备或躯体。
export function drawEnemy(c, { step = 0, wind = false } = {}) {
  poly(
    c,
    [
      [-9, -6],
      [-5, -24],
      [6, -24],
      [11, -4],
      [2, -1],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [-7, -6],
      [-3, -22],
      [4, -22],
      [8, -5],
    ],
    '#84739a',
  );
  rect(c, -5, -6, 11, 2, '#c4b295');
  rect(c, -6, -26, 14, 10, OUTLINE);
  rect(c, -4, -25, 10, 8, '#423f64');
  rect(c, 1, -23, 2, 2, '#f8e5ac');
  rect(c, 5, -23, 2, 2, '#f8e5ac');
  poly(
    c,
    [
      [-12, -27],
      [-8, -34],
      [4, -37],
      [12, -33],
      [16, -27],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [-10, -28],
      [-6, -33],
      [3, -35],
      [11, -32],
      [13, -28],
    ],
    '#c284a6',
  );
  rect(c, -3, -32, 3, 2, '#f8d6be');
  rect(c, 7, -31, 3, 2, '#f8d6be');
  rect(c, 13, -23, 2, 24, '#b39978');
  poly(
    c,
    [
      [10, -22],
      [9, -28],
      [14, -33],
      [19, -28],
      [18, -22],
    ],
    OUTLINE,
  );
  rect(c, 12, -28, 4, 6, wind ? '#fff0ba' : '#d1b2ef');
  return;
}

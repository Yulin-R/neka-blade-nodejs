// 类人敌人共用身体，装备由各怪物visual文件追加。
import { rect, poly, OUTLINE } from './enemy-visual-tools.js';
// 绘制普通类人敌人的腿部、身体和头部。
export function drawHumanoidBody(
  c,
  { player = false, golem = false, archer = false, blue, shade, skin },
  { step = 0 } = {},
) {
  const stride = Math.round(step);
  // A broad head, short torso and strong outline keep the character readable at native pixel size.
  if (player) {
    poly(
      c,
      [
        [-5, -19],
        [-10, -17 - stride],
        [-10, -7],
        [-4, -5],
      ],
      shade,
    );
  }
  rect(c, -5, -9, 5, 8 + stride, OUTLINE);
  rect(c, 1, -9, 5, 8 - stride, OUTLINE);
  rect(c, -4, -8, 3, 5 + stride, golem ? '#7c8f99' : '#5b715b');
  rect(c, 2, -8, 3, 5 - stride, golem ? '#91a1a2' : '#657d61');
  rect(c, -6, -3 + stride, 6, 3, '#493f44');
  rect(c, 1, -3 - stride, 7, 3, '#493f44');
  rect(c, -6, -19, 13, 12, OUTLINE);
  rect(c, -5, -18, 11, 9, golem ? '#8e9fa7' : blue);
  rect(c, -5, -17, 3, 8, golem ? '#bdc9bf' : shade);
  rect(c, -3, -16, 6, 7, golem ? '#aab7b5' : '#b39266');
  rect(c, -5, -10, 11, 2, '#564747');
  rect(c, -1, -10, 3, 2, '#f1ce79');
  if (!golem && !player) {
    poly(
      c,
      [
        [-7, -23],
        [-11, -27],
        [-12, -23],
        [-7, -19],
      ],
      OUTLINE,
    );
    poly(
      c,
      [
        [6, -24],
        [11, -27],
        [10, -20],
        [6, -19],
      ],
      OUTLINE,
    );
    rect(c, -10, -24, 3, 2, skin);
    rect(c, 7, -24, 3, 2, skin);
  }
  if (golem) {
    rect(c, -7, -30, 15, 13, OUTLINE);
    rect(c, -6, -29, 13, 11, '#a8b8b5');
    rect(c, -6, -29, 13, 3, '#d3d7be');
    rect(c, -6, -24, 13, 1, '#738c98');
    rect(c, -2, -23, 3, 2, '#303b4a');
    rect(c, 4, -23, 3, 2, '#303b4a');
    rect(c, -1, -23, 1, 1, '#f8df8e');
    rect(c, 5, -23, 1, 1, '#f8df8e');
  } else {
    poly(
      c,
      [
        [-7, -27],
        [-4, -31],
        [4, -31],
        [8, -27],
        [8, -17],
        [-7, -17],
      ],
      OUTLINE,
    );
    poly(
      c,
      [
        [-6, -26],
        [-3, -30],
        [3, -30],
        [7, -26],
        [7, -18],
        [-6, -18],
      ],
      blue,
    );
    rect(c, -6, -25, 4, 7, shade);
    rect(c, 0, -25, 7, 7, OUTLINE);
    rect(c, 1, -24, 6, 5, skin);
    rect(c, 5, -23, 2, 2, '#29313e');
    rect(c, 6, -24, 1, 1, '#fff2cc');
    rect(c, -3, -29, 6, 2, player ? '#7294ce' : archer ? '#dfad71' : '#b4d587');
    rect(c, -5, -18, 12, 2, player ? '#c9aa7a' : '#d59b64');
    if (!player && !archer) {
      rect(c, -5, -32, 2, 3, '#548857');
      rect(c, -2, -33, 3, 4, '#6b9c59');
    }
  }
  rect(c, 5, -17, 4, 6, OUTLINE);
  rect(c, 6, -16, 3, 4, skin);
}

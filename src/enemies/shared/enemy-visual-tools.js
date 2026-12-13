// 怪物像素绘图工具与轮廓色，不影响模拟和碰撞。
export { rect, poly, outline as OUTLINE } from '../../rendering/drawing-tools.js';
// 用逐行像素条绘制椭圆轮廓。
export function oval(c, x, y, rx, ry, color) {
  for (let row = -ry; row <= ry; row++) {
    const width = Math.round(rx * Math.sqrt(Math.max(0, 1 - (row * row) / (ry * ry))));
    c.fillStyle = color;
    c.fillRect(Math.round(x - width), Math.round(y + row), Math.round(width * 2 + 1), 1);
  }
}

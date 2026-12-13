// 共用像素矩形、多边形和带轮廓肢体绘图工具。
export const outline = '#25313f';
// 按整像素坐标填充矩形。
export function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
// 按整像素顶点闭合并填充多边形。
export function poly(c, points, color) {
  c.fillStyle = color;
  c.beginPath();
  points.forEach(([x, y], i) =>
    i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y)),
  );
  c.closePath();
  c.fill();
}
// 以外轮廓和内色两次描边绘制肢体。
export function limb(c, points, color, width = 3) {
  c.lineCap = 'square';
  c.lineJoin = 'round';
  for (const [stroke, w] of [
    [outline, width + 2],
    [color, width],
  ]) {
    c.strokeStyle = stroke;
    c.lineWidth = w;
    c.beginPath();
    points.forEach(([x, y], i) =>
      i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y)),
    );
    c.stroke();
  }
}

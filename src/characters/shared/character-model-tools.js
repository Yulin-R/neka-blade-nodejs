// 人物专用几何与配色；沿用0.6的程序绘制、动作坐标和武器握点。
import { rect, poly } from '../../rendering/drawing-tools.js';
export const MODEL_COLORS = {
  outline: '#161c29',
  face: '#101722',
  faceEdge: '#222738',
  eye: '#82ced7',
  eyeLight: '#c4e8e0',
  ivory: '#e2d9c9',
  ivoryShade: '#aaadb0',
  gold: '#d6b279',
  coral: '#cf827b',
  coralShade: '#925b68',
  belt: '#343846',
  boot: '#414b58',
  steelDark: '#536578',
  steel: '#94a8b6',
  steelLight: '#d2dce0',
  fiberDark: '#626247',
  fiber: '#9b9564',
  fiberLight: '#c7bb85',
};
// 局部造型缩入原有身体骨架；脚底、肩部和武器握点仍由原姿态控制。
const MODEL_SCALE = 0.7;
export function modelPoly(c, points, color) {
  poly(
    c,
    points.map(([x, up]) => [x * MODEL_SCALE, -up * MODEL_SCALE]),
    color,
  );
}
export function modelRect(c, x, up, width, height, color) {
  rect(
    c,
    x * MODEL_SCALE,
    -(up + height) * MODEL_SCALE,
    Math.max(1, Math.round(width * MODEL_SCALE)),
    Math.max(1, Math.round(height * MODEL_SCALE)),
    color,
  );
}
export function modelEye(c, x, up) {
  const px = Math.round(x * MODEL_SCALE);
  const py = Math.round(-(up + 3) * MODEL_SCALE);
  rect(c, px, py, 1, 3, MODEL_COLORS.eye);
  rect(c, px, py + 1, 1, 1, MODEL_COLORS.eyeLight);
}
// 只替换人物的描边色，不改变共用武器和怪物的轮廓。
export function modelLimb(c, points, color, width = 3) {
  c.lineCap = 'square';
  c.lineJoin = 'round';
  for (const [stroke, lineWidth] of [
    [MODEL_COLORS.outline, width + 2],
    [color, width],
  ]) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.beginPath();
    points.forEach(([x, y], i) => {
      if (i) {
        c.lineTo(Math.round(x), Math.round(y));
      } else {
        c.moveTo(Math.round(x), Math.round(y));
      }
    });
    c.stroke();
  }
}

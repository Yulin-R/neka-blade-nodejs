// 将main原生像素矩形映射到0.6握点；不修改Canvas变换或战斗状态。
// forward：向上的原图旋转为向右；bow：弓身镜像，使箭头朝0.6的前方。
export function drawModelBoxes(c, boxes, [gripX, gripY], scale, axis = 'forward') {
  for (const [x, y, width, height, color] of boxes) {
    const left = axis === 'bow' ? gripX - x - width : gripY - y - height;
    const top = axis === 'bow' ? y - gripY : x - gripX;
    const w = axis === 'bow' ? width : height;
    const h = axis === 'bow' ? height : width;
    // 两条边分别取整，缩放后相邻像素仍然连续，不产生半像素缝隙。
    const px = Math.round(left * scale);
    const py = Math.round(top * scale);
    c.fillStyle = color;
    c.fillRect(px, py, Math.round((left + w) * scale) - px, Math.round((top + h) * scale) - py);
  }
}

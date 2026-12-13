// 统一远程弹体与辅助线的射击原点、鼠标/摇杆瞄准和散射角。
export const shotSpreads = (move) => (move.fan ? [-0.22, 0, 0.22] : [0]);
// 计算实际射击点和归一化瞄准方向。
export function shotAim(p) {
  const dir = p.action?.dir ?? p.dir ?? 1;
  const angle = (p.aim || 0) * 0.55;
  const target = p.aimTarget;
  if (Number.isFinite(target?.x) && Number.isFinite(target?.y)) {
    const x = target.x - p.x;
    const y = target.y - (p.y + 1.1);
    const length = Math.hypot(x, y);
    if (length > 1e-6) {
      const dx = x / length;
      const dy = y / length;
      return { x: p.x + dx * 0.45, y: p.y + 1.1 + dy * 0.45, dx, dy };
    }
  }
  return { x: p.x + dir * 0.45, y: p.y + 1.1, dx: Math.cos(angle) * dir, dy: Math.sin(angle) };
}

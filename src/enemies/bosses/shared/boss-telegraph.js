// 首领技能的追踪虚线、锁定实线和致命落雷区域。
import { rect, OUTLINE } from '../../shared/enemy-visual-tools.js';
import { X, Y } from '../../../rendering/world-coordinates.js';
// 绘制首领当前技能的预警范围。
export function drawBossTelegraph(g) {
  const b = g.boss;
  const c = this.ctx;
  if (!b.alive || b.state !== 'attack') {
    return;
  }
  const m = b.move;
  const active = b.t >= m.start;
  if (m.kind === 'doom') {
    for (const xx of b.zones) {
      const x = X(xx - 1.55);
      const y = Y(10);
      const w = X(3.1);
      const h = X(9);
      rect(c, x, y, w, h, active ? '#ffe9dbea' : '#bc315e35');
      rect(c, x, Y(1) - 8, w, 8, active ? '#fff5cd' : '#ed6985');
      c.strokeStyle = active ? '#fff1c8' : '#e96382';
      c.lineWidth = 3;
      c.setLineDash(active ? [] : [8, 8]);
      c.strokeRect(x, y, w, h);
      c.setLineDash([]);
      c.textAlign = 'center';
      c.font = 'bold 14px monospace';
      c.strokeStyle = OUTLINE;
      c.lineWidth = 4;
      const text = b.t < m.lock ? '致命落雷 · 即将锁定' : '已锁定 · 离开红区 / 闪避';
      c.strokeText(text, X(xx), y - 13);
      c.fillStyle = '#fff0e1';
      c.fillText(text, X(xx), y - 13);
      rect(c, x, Y(1) - 15, w * Math.min(1, b.t / m.start), 4, '#ffb4bc');
    }
  } else if (m.kind === 'sigil') {
    if (!active) {
      this.aimLine(b, 1.3, m.lock);
    }
  } else {
    const left = b.dir > 0 ? b.x + 0.2 : b.x - m.range;
    rect(c, X(left), Y(1) - 9, X(m.range - 0.2), 7, active ? '#fff6cb' : '#e9b86ba0');
    c.strokeStyle = '#ffe7a7';
    c.lineWidth = 2;
    c.strokeRect(X(left), Y(2.6), X(m.range - 0.2), X(1.6));
  }
}

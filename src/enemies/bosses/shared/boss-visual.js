// 首领共享石甲、树冠、武器与核心绘制，通过专属配色区分。
import { rect, poly, oval, OUTLINE } from '../../shared/enemy-visual-tools.js';
import { X, Y } from '../../../rendering/world-coordinates.js';
import { impactPose } from '../../../rendering/impact-pose.js';
// 使用对应首领的配色与姿态绘制。
export function drawBoss(g, b, frame, profile) {
  const c = this.ctx;
  const x = X(b.x);
  const y = Y(b.y);
  const recoil = impactPose(b.impact, g.frame, !b.alive);
  c.save();
  c.translate(x + recoil.x * 3, y + recoil.y * 3);
  c.globalAlpha = recoil.alpha;
  oval(c, 0, 1, 39, 7, '#24413f66');
  c.scale(b.dir * 3, 3);
  c.rotate(recoil.angle * 0.35 * b.dir);
  const final = profile.final;
  const wood = profile.wood;
  const light = profile.light;
  const glow = b.state === 'exposed' ? '#ffeb99' : profile.glow;
  const flash = b.flashUntil > g.frame;
  const step = b.state === 'idle' ? Math.sin(g.frame * 0.16) * 2 : 0;
  for (const [xx, yy] of [
    [-10, step],
    [6, -step],
  ]) {
    rect(c, xx, -18, 8, 18 + yy, OUTLINE);
    rect(c, xx + 1, -17, 6, 14 + yy, wood);
    rect(c, xx - 2, -4 + yy, 12, 4, OUTLINE);
  }
  poly(
    c,
    [
      [-17, -41],
      [-10, -48],
      [11, -48],
      [18, -40],
      [13, -16],
      [-13, -16],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [-15, -40],
      [-9, -46],
      [10, -46],
      [16, -39],
      [11, -18],
      [-11, -18],
    ],
    flash ? '#fff7e2' : wood,
  );
  rect(c, -10, -39, 20, 5, light);
  rect(c, -9, -28, 18, 3, light);
  poly(
    c,
    [
      [0, -38],
      [7, -31],
      [0, -23],
      [-7, -31],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [0, -36],
      [5, -31],
      [0, -25],
      [-5, -31],
    ],
    glow,
  );
  rect(c, -9, -61, 18, 17, OUTLINE);
  rect(c, -8, -60, 16, 14, flash ? '#fff7e2' : light);
  rect(c, -7, -56, 14, 5, wood);
  rect(c, 2, -54, 5, 3, glow);
  if (final) {
    poly(
      c,
      [
        [-9, -59],
        [-18, -71],
        [-13, -70],
        [-7, -65],
        [-4, -78],
        [0, -74],
        [2, -64],
        [12, -73],
        [18, -73],
        [10, -60],
      ],
      OUTLINE,
    );
    poly(
      c,
      [
        [-7, -60],
        [-13, -68],
        [-6, -64],
        [-3, -74],
        [0, -64],
        [13, -70],
        [8, -60],
      ],
      '#b49f78',
    );
  } else {
    rect(c, -12, -64, 24, 5, OUTLINE);
    rect(c, -10, -63, 20, 3, '#b3c18d');
    rect(c, -6, -68, 4, 5, '#79a876');
  }
  rect(c, -21, -40, 9, 18, OUTLINE);
  rect(c, -20, -39, 7, 16, wood);
  rect(c, 12, -40, 9, 18, OUTLINE);
  rect(c, 13, -39, 7, 16, light);
  const m = b.move;
  const t = b.t;
  const wind = b.state === 'attack' && t < m.start;
  let angle = 0.6;
  if (wind) {
    angle = 0.6 - 2.6 * Math.min(1, t / Math.max(1, m.start - 4));
  } else if (b.state === 'attack') {
    angle = -2 + 3 * Math.min(1, (t - m.start + 1) / Math.max(1, m.active));
  }
  if (b.state === 'exposed') {
    angle = 1.2;
  }
  c.save();
  c.translate(18, -30);
  c.rotate(angle);
  rect(c, -4, -2, 13, 4, '#715447');
  rect(c, 7, -6, 4, 12, '#d6b67d');
  poly(
    c,
    [
      [11, -5],
      [39, -5],
      [46, 0],
      [39, 5],
      [11, 5],
    ],
    OUTLINE,
  );
  poly(
    c,
    [
      [12, -4],
      [38, -4],
      [43, 0],
      [12, 2],
    ],
    flash ? '#fff' : light,
  );
  rect(c, 14, 2, 25, 2, glow);
  c.restore();
  for (let i = 0; i < b.seals; i++) {
    rect(c, -12 + i * 10, -83, 5, 5, glow);
    rect(c, -11 + i * 10, -84, 3, 7, glow);
  }
  c.restore();
}

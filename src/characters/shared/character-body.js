// 共享原有身体骨架、左右手遮挡及武器握持；人物新造型只负责外观。
import { mix } from '../../rendering/render-math.js';
import { rect, poly } from '../../rendering/drawing-tools.js';
import { MODEL_COLORS, modelLimb as limb } from './character-model-tools.js';
import { drawWeapon, WEAPON_VISUALS } from '../../weapons/shared/weapon-visuals.js';
import { drawCharacterLayer, characterVisualFor } from './character-visuals.js';
const outline = MODEL_COLORS.outline;
// 姿态、前后手遮挡、身体倾斜和翻滚全部沿用0.6，换装不参与碰撞。
export function drawHero(c, p, heavy = false) {
  const palette = characterVisualFor(p.character);
  const { blue, shade } = palette;
  const rightNear = p.facing < 0;
  c.save();
  if (p.roll) {
    c.translate(0, mix(-15, -11, p.tuck));
    c.rotate(p.roll);
    c.scale(mix(1, 0.85, p.tuck), mix(1, 0.7, p.tuck));
    c.translate(0, mix(15, 16, p.tuck));
  }
  for (const [footX, footY, hip, color] of [
    [p.backFootX, p.backFootY, -3, MODEL_COLORS.boot],
    [p.frontFootX, p.frontFootY, 3, MODEL_COLORS.boot],
  ]) {
    limb(
      c,
      [
        [hip + p.bodyX, -8 + p.bodyY],
        [footX * 0.5 + hip * 0.5, -4 + footY * 0.3],
        [footX, footY - 2],
      ],
      color,
    );
    rect(c, footX - 2, footY - 3, 7, 3, outline);
    rect(c, footX - 1, footY - 3, 5, 2, hip < 0 ? MODEL_COLORS.ivoryShade : MODEL_COLORS.ivory);
  }
  c.translate(p.bodyX, p.bodyY);
  c.rotate(p.lean);
  drawCharacterLayer(c, p, 'cape', palette);
  // 保留左右朝向下远近手的遮挡关系和右手主握规则。
  if (rightNear) {
    freeHand(c, p, -4, shade, heavy, palette);
  } else {
    armedHand(c, p, heavy, -4, shade, palette);
  }
  // 保留原躯干基底，维持武器手臂在身体前后的遮挡锚点。
  rect(c, -6, -19, 13, 12, outline);
  rect(c, -5, -18, 11, 9, blue);
  drawCharacterLayer(c, p, 'body', palette);
  c.save();
  c.translate(0, -18);
  c.rotate(p.head);
  c.translate(0, 18);
  drawCharacterLayer(c, p, 'head', palette);
  c.restore();
  if (rightNear) {
    armedHand(c, p, heavy, 5, blue, palette);
  } else {
    freeHand(c, p, 5, blue, heavy, palette);
  }
  c.restore();
}

// 绘制未主握武器的手臂，按朝向调整遮挡。
function freeHand(c, p, shoulder, color, heavy, palette) {
  const x = p.backHandX + (shoulder === 5 && p.weapon === 'blade' && !heavy ? 12 : 0);
  limb(
    c,
    [
      [shoulder, -17],
      [(shoulder + x) * 0.5, -15],
      [x, p.backHandY],
    ],
    color,
    palette.sleeveWidth,
  );
  rect(c, x - 1, p.backHandY - 1, 3, 3, MODEL_COLORS.ivory);
}
// 绘制主握手、武器和挥光。
function armedHand(c, p, heavy, shoulder, color, palette) {
  if (p.swing && p.thrust) {
    const tipX = p.handX + Math.cos(p.sword) * WEAPON_VISUALS.rapier.tip;
    const tipY = p.handY + Math.sin(p.sword) * WEAPON_VISUALS.rapier.tip;
    poly(
      c,
      [
        [p.handX - 13, p.handY - 2],
        [tipX - 4, tipY - 3],
        [tipX + 3, tipY],
        [tipX - 4, tipY + 3],
        [p.handX - 13, p.handY + 2],
      ],
      '#c5fff5aa',
    );
    c.strokeStyle = '#effffc';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(p.handX - 8, p.handY);
    c.lineTo(tipX + 3, tipY);
    c.stroke();
  } else if (p.swing) {
    const visual = WEAPON_VISUALS[p.weapon] || WEAPON_VISUALS.blade;
    const radius = heavy ? visual.heavyRadius : visual.lightRadius;
    const points = [];
    const start = Math.max(-2.1, p.sword - 1.7);
    for (let i = 0; i <= 12; i++) {
      const a = mix(start, p.sword, i / 12);
      points.push([p.handX + Math.cos(a) * radius, p.handY + Math.sin(a) * radius]);
    }
    for (let i = 12; i >= 0; i--) {
      const a = mix(start, p.sword, i / 12);
      points.push([p.handX + Math.cos(a) * (radius - 7), p.handY + Math.sin(a) * (radius - 7)]);
    }
    poly(c, points, heavy ? '#ffe29dbb' : '#d7fff4bb');
    c.strokeStyle = heavy ? '#fff3ca' : '#f0fffa';
    c.lineWidth = 1.5;
    c.beginPath();
    points
      .slice(0, 13)
      .forEach(([x, y], i) =>
        i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x), Math.round(y)),
      );
    c.stroke();
  }
  limb(
    c,
    [
      [shoulder, -17],
      [(shoulder + p.handX) * 0.5 + 2, (-17 + p.handY) * 0.5 + 2],
      [p.handX, p.handY],
    ],
    color,
    palette.sleeveWidth,
  );
  rect(c, p.handX - 1, p.handY - 1, 3, 3, MODEL_COLORS.ivory);
  c.save();
  c.translate(p.handX, p.handY);
  c.rotate(p.sword);

  drawWeapon(c, p);
  c.restore();
}

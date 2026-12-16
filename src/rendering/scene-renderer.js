// 绘制场景、角色、怪物、弹体、控制领域与战斗反馈；所有绘制只读模拟。
import { drawEnemy, drawBoss, drawBossTelegraph } from '../enemies/shared/enemy-visuals.js';
import { ENEMY, isRanged } from '../enemies/enemies-index.js';
import { PLATFORMS } from '../world/world-defaults.js';
import {
  hurtbox,
  meleeSweepSegments,
  meleeSweepPolygons,
  meleeAttackEnvelope,
} from '../core/core-collision.js';
import { S, H, X, Y, SPRITE_SCALE } from './world-coordinates.js';
import { rect, poly, outline as OUTLINE } from './drawing-tools.js';
import { MAPS } from '../world/world-maps.js';
import { heroPose, drawHero, impactPose } from '../characters/characters-visual-index.js';
import { CHARACTERS, SKILLS } from '../characters/characters-index.js';
import { shotGuide } from '../weapons/weapons-index.js';
// 创建固定种子的伪随机序列，保证画面可重现。
function rng(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
// 用逐行像素条绘制椭圆轮廓。
function oval(c, x, y, rx, ry, color) {
  for (let row = -ry; row <= ry; row++) {
    const width = Math.round(rx * Math.sqrt(Math.max(0, 1 - (row * row) / (ry * ry))));
    rect(c, x - width, y + row, width * 2 + 1, 1, color);
  }
}
// 绘制地表花草装饰。
function flower(c, x, y, color = '#ffe391') {
  rect(c, x, y - 5, 1, 5, '#386a43');
  rect(c, x - 2, y - 5, 5, 2, color);
  rect(c, x, y - 7, 2, 5, color);
  rect(c, x, y - 5, 1, 1, '#fff4d5');
}
// 用确定性随机种子生成树叶层次。
function foliage(c, x, y, size, palette, seed) {
  const random = rng(seed);
  for (let i = 0; i < 26; i++) {
    const xx = x + (random() - 0.5) * size * 1.6;
    const yy = y + (random() - 0.5) * size * 0.7;
    const r = 4 + random() * size * 0.22;
    const tone = Math.floor(random() * palette.length);
    oval(c, xx, yy, r, r * 0.55, palette[tone]);
    // Small stepped leaves break up each crown, with light along its upper edge.
    for (let j = 0; j < r * 2; j++) {
      const dx = (random() * 2 - 1) * r;
      const dy = (random() * 2 - 1) * r * 0.5;
      if ((dx * dx) / (r * r) + (dy * dy) / (r * r * 0.25) > 0.85) {
        continue;
      }
      const light = dy < 0 ? Math.min(palette.length - 1, tone + 1) : Math.max(0, tone - 1);
      rect(c, xx + dx, yy + dy, 2 + random() * 3, 1, palette[light]);
      rect(c, xx + dx + 1, yy + dy - 1, 2, 1, palette[light]);
    }
  }
}
// 组合树干与树冠像素层。
function tree(c, x, y, size, seed, back = false) {
  const dark = back ? '#689f8c' : '#534c48';
  const light = back ? '#82b5a0' : '#8b7154';
  const w = Math.max(6, size * 0.17);
  poly(
    c,
    [
      [x - w, y],
      [x - w * 0.55, y - size],
      [x + w * 0.6, y - size],
      [x + w, y],
    ],
    dark,
  );
  rect(c, x - w * 0.3, y - size + 5, w * 0.35, size - 5, light);
  poly(
    c,
    [
      [x - 2, y - size * 0.55],
      [x - size * 0.47, y - size * 0.93],
      [x - size * 0.35, y - size * 0.98],
      [x + 5, y - size * 0.63],
    ],
    dark,
  );
  poly(
    c,
    [
      [x, y - size * 0.62],
      [x + size * 0.32, y - size * 0.94],
      [x + size * 0.4, y - size * 0.88],
      [x + 5, y - size * 0.52],
    ],
    dark,
  );
  foliage(
    c,
    x,
    y - size,
    size * 0.65,
    back ? ['#75b19c', '#87bba0', '#9bc9a7'] : ['#235e4a', '#327d4d', '#50a352', '#8acb62'],
    seed,
  );
  if (!back) {
    for (let i = 0; i < 7; i++) {
      rect(c, x - w * 0.5 + (i % 3) * 3, y - size * 0.76 + i * 9, 2, 4, '#403e43');
    }
    poly(
      c,
      [
        [x - w, y - 15],
        [x - w - 11, y],
        [x + w + 13, y],
        [x + w, y - 12],
      ],
      dark,
    );
    rect(c, x - w - 6, y - 2, w * 2 + 12, 2, '#4b8b4c');
  }
}
function terrain(c, x, y, w, depth, seed) {
  const r = rng(seed);
  rect(c, x - 1, y, w + 2, depth, OUTLINE);
  rect(c, x, y + 2, w, depth - 3, '#494456');
  rect(c, x, y + 2, w, 6, '#945f64');
  for (let i = 0; i < w * 1.6; i++) {
    const xx = x + Math.floor(r() * w);
    const yy = y + 5 + Math.floor(r() * (depth - 6));
    rect(
      c,
      xx,
      yy,
      1 + r() * 2,
      1 + r() * 2,
      ['#b58079', '#6f5863', '#39394c'][Math.floor(r() * 3)],
    );
  }
  rect(c, x - 1, y, w + 2, 3, '#358853');
  rect(c, x, y, w, 2, '#89db6b');
  for (let xx = x; xx < x + w; xx += 3) {
    rect(c, xx, y + 2, 2, 2 + Math.floor(r() * 3), '#49b464');
    if (r() > 0.45) {
      rect(c, xx, y - 2 - Math.floor(r() * 3), 1, 5, '#75d66a');
    }
  }
}
function stone(c, x, y, w, h, seed) {
  const r = rng(seed);
  rect(c, x, y, w, h, OUTLINE);
  rect(c, x + 1, y + 1, w - 2, h - 2, '#929a9d');
  rect(c, x + 1, y + 1, w - 2, 2, '#c3cac1');
  for (let yy = y + 7; yy < y + h - 2; yy += 8) {
    rect(c, x + 1, yy, w - 2, 1, '#687581');
    rect(c, x + 4 + (Math.floor(yy / 8) % 2) * 5, yy - 6, 1, 6, '#6e7c83');
  }
  for (let i = 0; i < 6; i++) {
    rect(c, x + 2 + r() * (w - 4), y + 3 + r() * (h - 5), 2, 1, '#b1b8ae');
  }
  rect(c, x, y, w, 2, '#76ae61');
  rect(c, x + 2, y + 2, 4, 2, '#96c76b');
}
export class Renderer {
  // 初始化本模块状态及依赖。
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.debug = false;
    this.shake = true;
    this.background = document.createElement('canvas');
    this.background.width = 512;
    this.background.height = 288;
    this.paintBackground();
    this.arena = document.createElement('canvas');
    this.arena.width = 512;
    this.arena.height = 288;
    this.paintBackground(this.arena, true);
    this.hitSprite = document.createElement('canvas');
    this.hitSprite.width = 80;
    this.hitSprite.height = 48;
    this.heroSprite = document.createElement('canvas');
    this.heroSprite.width = 192;
    this.heroSprite.height = 128;
    this.scenes = new Map();
    this.props = new Map();
    this.assetsReady = Promise.all(
      [88, 124, 128, 130].map(async (id) => {
        const im = new Image();
        im.src =
          './assets/vendor/kenney-pixel-platformer/Tiles/tile_' +
          String(id).padStart(4, '0') +
          '.png';
        await im.decode();
        this.props.set(id, im);
      }),
    );
    const portrait = document.getElementById('portrait-sprite');
    if (portrait) {
      this.updatePortrait('wanderer');
    }
  }
  // 绘制确定性的森林背景并复用离屏画布。
  paintBackground(canvas = this.background, arena = false, map = null) {
    const c = canvas.getContext('2d');
    const r = rng(90217);
    c.imageSmoothingEnabled = false;
    rect(c, 0, 0, 512, 288, '#70cddd');
    for (let i = 0; i < 18; i++) {
      rect(c, 0, i * 10, 512, 10, `rgb(${92 + i * 6},${185 + i * 3},${219 - i})`);
    }
    for (const [x, y, w] of [
      [78, 40, 64],
      [236, 25, 49],
      [356, 67, 78],
      [435, 21, 52],
    ]) {
      rect(c, x, y, w, 5, '#f7f5df');
      rect(c, x + 8, y - 6, w - 20, 6, '#f7f5df');
      rect(c, x + 19, y - 11, w - 36, 5, '#f7f5df');
      rect(c, x - 7, y + 5, w + 20, 3, '#d7e7d8');
    }
    poly(
      c,
      [
        [0, 192],
        [0, 125],
        [48, 104],
        [76, 121],
        [114, 78],
        [148, 92],
        [173, 155],
        [224, 116],
        [276, 163],
        [324, 92],
        [355, 108],
        [397, 78],
        [431, 121],
        [480, 91],
        [512, 112],
        [512, 288],
        [0, 288],
      ],
      '#88b8b8',
    );
    poly(
      c,
      [
        [0, 200],
        [80, 150],
        [130, 178],
        [178, 129],
        [225, 146],
        [281, 184],
        [347, 139],
        [402, 162],
        [445, 126],
        [512, 168],
        [512, 288],
        [0, 288],
      ],
      '#6fa99d',
    );
    // A pale ruined arch echoes the scale and open-air fantasy of the reference.
    poly(
      c,
      [
        [223, 155],
        [222, 121],
        [231, 90],
        [251, 69],
        [283, 56],
        [327, 55],
        [365, 68],
        [393, 94],
        [411, 129],
        [407, 155],
        [392, 130],
        [379, 107],
        [355, 88],
        [324, 79],
        [288, 79],
        [262, 89],
        [246, 108],
        [240, 155],
      ],
      '#85969e',
    );
    poly(
      c,
      [
        [224, 127],
        [229, 100],
        [246, 77],
        [275, 61],
        [313, 58],
        [350, 65],
        [382, 86],
        [403, 118],
        [397, 121],
        [377, 95],
        [348, 77],
        [314, 70],
        [279, 73],
        [255, 86],
        [239, 108],
        [235, 128],
      ],
      '#c3cdc3',
    );
    stone(c, 224, 130, 17, 126, 4);
    stone(c, 394, 140, 17, 124, 6);
    rect(c, 221, 128, 23, 5, '#b8c6b8');
    rect(c, 391, 138, 23, 5, '#b8c6b8');
    for (let i = 0; i < 12; i++) {
      const xx = 243 + i * 13;
      const yy = 86 - Math.sin((i / 11) * Math.PI) * 15;
      rect(c, xx, yy, 5, 1, '#788f96');
    }
    // Soft distant forest and closer textured trees frame, rather than cover, the platforms.
    for (const [x, size] of [
      [16, 106],
      [100, 92],
      [167, 115],
      [283, 82],
      [359, 106],
      [473, 120],
    ]) {
      tree(c, x, 266, size, x * 37, true);
    }
    poly(
      c,
      [
        [0, 265],
        [0, 225],
        [70, 232],
        [130, 213],
        [179, 226],
        [236, 243],
        [292, 220],
        [361, 230],
        [410, 207],
        [470, 221],
        [512, 212],
        [512, 288],
        [0, 288],
      ],
      '#559e67',
    );
    for (let x = 0; x < 512; x += 33) {
      foliage(c, x, 252 + Math.sin(x) * 8, 31, ['#4a975f', '#69ad63', '#77b866'], x + 904);
    }
    tree(c, 61, 272, 203, 320);
    tree(c, 464, 272, 177, 516);
    // Canopy clusters use a fixed low-resolution pixel grid, never smooth vector leaves.
    foliage(c, 9, 8, 104, ['#235e4a', '#327d4d', '#50a352', '#8acb62'], 22);
    foliage(c, 504, 6, 85, ['#2d704b', '#43934e', '#73bc59'], 17);
    poly(
      c,
      [
        [171, 50],
        [203, 55],
        [139, 272],
        [113, 272],
      ],
      '#fff7bf14',
    );
    poly(
      c,
      [
        [352, 40],
        [364, 43],
        [305, 272],
        [288, 272],
      ],
      '#fff7bf17',
    );
    // Original grass/dirt tiles keep every collision edge visible.
    terrain(c, 0, 272, 512, 16, 441);
    for (const [i, p] of (arena ? [] : map?.platforms || PLATFORMS).entries()) {
      const x = p.left * 16;
      const y = 288 - p.y * 16;
      const w = (p.right - p.left) * 16;
      if (map?.theme === 'canopy') {
        rect(c, x, y, w, 6, OUTLINE);
        for (let xx = x; xx < x + w; xx += 10) {
          rect(c, xx, y + 1, 9, 4, '#b3966b');
          rect(c, xx, y - 13, 2, 15, '#746655');
        }
        rect(c, x, y - 11, w, 2, '#bea577');
      } else if (map?.theme === 'ruins') {
        stone(c, x, y, w, 12, 200 + i);
      } else {
        terrain(c, x, y, w, 12, 200 + i);
      }
      for (let xx = x + 5; xx < x + w - 5; xx += 17) {
        rect(c, xx, y + 11, 1, 5 + (xx % 11), '#397554');
        rect(c, xx - 1, y + 15, 3, 2, '#62a45f');
      }
      flower(c, x + 9, y, '#f2b7d5');
      flower(c, x + w - 10, y, '#e7d06b');
    }
    if (!arena) {
      const wall = map?.wall || { left: 14, right: 15, top: 3 };
      stone(
        c,
        wall.left * 16,
        288 - wall.top * 16,
        (wall.right - wall.left) * 16,
        (wall.top - 1) * 16,
        84,
      );
    } else {
      for (const x of [100, 220, 340]) {
        stone(c, x, 260, 32, 12, x);
        rect(c, x + 10, 262, 3, 7, '#8de1c4');
        rect(c, x + 18, 262, 3, 7, '#8de1c4');
      }
      for (const x of [3, 495]) {
        stone(c, x, 218, 14, 54, x);
        rect(c, x + 4, 225, 6, 9, '#94e8da');
      }
    }
    for (const [x, y] of [
      [18, 272],
      [103, 272],
      [206, 272],
      [246, 272],
      [370, 272],
      [425, 272],
      [124, 232],
      [344, 192],
    ]) {
      if (!arena || y === 272) {
        flower(c, x, y);
        flower(c, x + 5, y, '#d9bce8');
      }
    }
    for (const [x, y] of [
      [95, 272],
      [217, 272],
      [403, 272],
      [192, 232],
      [355, 192],
    ]) {
      if (!arena || y === 272) {
        rect(c, x, y - 4, 3, 4, '#d8c9a2');
        rect(c, x - 3, y - 7, 9, 4, '#793c57');
        rect(c, x - 2, y - 8, 7, 3, '#d9897d');
        rect(c, x, y - 7, 2, 1, '#f3d0a6');
      }
    }
    // Trail marker, discarded pottery and blue waystone are environmental storytelling only.
    rect(c, 44, 255, 2, 17, '#715a4d');
    rect(c, 40, 252, 17, 7, OUTLINE);
    rect(c, 41, 253, 15, 5, '#bc9c6a');
    rect(c, 47, 255, 7, 1, '#655243');
    rect(c, 51, 254, 2, 3, '#655243');
    for (const x of [135, 304, 430]) {
      rect(c, x, 266, 7, 6, '#755a5b');
      rect(c, x + 1, 265, 5, 2, '#b28a73');
      rect(c, x + 3, 267, 1, 4, '#533f4f');
    }
    poly(
      c,
      [
        [62, 269],
        [60, 258],
        [64, 250],
        [68, 258],
        [66, 269],
      ],
      OUTLINE,
    );
    poly(
      c,
      [
        [63, 267],
        [62, 258],
        [64, 253],
        [66, 258],
        [65, 267],
      ],
      '#99e7df',
    );
    rect(c, 63, 256, 1, 7, '#e9f6d8');
    // Door frame is decorative; the real exit trigger remains x=30.5.
    stone(c, 478, 228, 7, 44, 97);
    stone(c, 499, 228, 7, 44, 98);
    stone(c, 483, 221, 18, 8, 99);
    rect(c, 485, 229, 14, 43, '#25394e');
    rect(c, 481, 224, 22, 2, '#cbd2bc');
    for (let i = 0; i < 96; i++) {
      const x = Math.floor(r() * 512);
      rect(c, x, 270 - Math.floor(r() * 4), 1, 3 + Math.floor(r() * 3), '#a0db72');
    }
    if (map?.theme === 'ruins') {
      rect(c, 0, 0, 512, 288, '#575a9420');
    }
  }
  // 按当前职业更新小头像。
  updatePortrait(character) {
    const canvas = document.getElementById('portrait-sprite');
    if (!canvas) {
      return;
    }
    const c = canvas.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    rect(c, 0, 0, 36, 36, '#73a09d');
    c.save();
    // 保留人物像素比例，让兽耳与头环完整落在头像内；下部按头像裁切。
    c.translate(17, 40);
    drawHero(c, heroPose({ character, grounded: true }, 0));
    c.restore();
    canvas.setAttribute('aria-label', CHARACTERS[character].name + '头像');
  }
  // 绘制营地预览和所选人物武器。
  drawCamp(canvas, character, weapon) {
    const c = canvas.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(this.background, 0, 145, 512, 143, 0, 0, 420, 180);
    poly(
      c,
      [
        [18, 153],
        [72, 56],
        [124, 153],
      ],
      '#31484c',
    );
    poly(
      c,
      [
        [22, 149],
        [72, 63],
        [118, 149],
      ],
      '#b5ac7e',
    );
    poly(
      c,
      [
        [72, 66],
        [76, 149],
        [118, 149],
      ],
      '#7b8c72',
    );
    poly(
      c,
      [
        [59, 150],
        [73, 98],
        [91, 150],
      ],
      '#344a4d',
    );
    rect(c, 194, 155, 57, 5, '#6f5346');
    rect(c, 211, 148, 37, 5, '#886b50');
    poly(
      c,
      [
        [201, 148],
        [214, 116],
        [220, 132],
        [228, 108],
        [241, 148],
      ],
      '#efb16d',
    );
    poly(
      c,
      [
        [211, 148],
        [220, 129],
        [230, 148],
      ],
      '#ffedb5',
    );
    c.save();
    c.translate(158, 153);
    c.scale(2.5, 2.5);
    drawHero(
      c,
      heroPose(
        {
          character,
          weapon:
            weapon ||
            (character === 'mystic' ? 'staff' : character === 'warden' ? 'glaive' : 'blade'),
          grounded: true,
        },
        0,
      ),
    );
    c.restore();
    rect(c, 324, 67, 4, 96, '#705d49');
    rect(c, 328, 71, 53, 34, '#426b67');
    rect(c, 332, 76, 45, 24, '#85b5a2');
    c.fillStyle = '#f6e5ad';
    c.font = '16px monospace';
    c.fillText('守望', 337, 94);
  }
  // 只读绘制游戏，再同步HUD与反馈提示。
  draw(g, frame) {
    const c = this.ctx;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 1536, 864);
    rect(c, 0, 768, 1536, 96, '#234554');
    rect(c, 0, 768, 1536, 3, '#83b3b5');
    c.save();
    c.beginPath();
    c.rect(0, 0, 1536, 768);
    c.clip();
    const impact = g.events.findLast(
      (e) => g.frame - e.frame < 8 && ['hit', 'hurt', 'break'].includes(e.type),
    );
    if (this.shake && impact) {
      const age = g.frame - impact.frame;
      const power = (impact.type === 'hit' ? 2 : 4) * (1 - age / 8);
      c.translate(
        Math.round(Math.sin(g.frame * 2.1) * power),
        Math.round(Math.cos(g.frame * 1.7) * power * 0.4),
      );
    }
    const map = MAPS[g.options.room?.layout];
    let scene = g.boss ? this.arena : this.background;
    if (map && !g.boss) {
      if (!this.scenes.has(map.name)) {
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 288;
        this.paintBackground(canvas, false, map);
        this.scenes.set(map.name, canvas);
      }
      scene = this.scenes.get(map.name);
    }
    c.drawImage(scene, 0, -96, 1536, 864);
    if (g.options.room?.tint) {
      rect(c, 0, 0, 1536, 768, g.options.room.tint);
    }
    if (g.boss) {
      this.bossTelegraph(g);
    }
    this.exploration(g, frame);
    this.exit(g, frame);
    if (g.phase === 'observe') {
      c.fillStyle = '#e3f5c5';
      c.strokeStyle = OUTLINE;
      c.font = 'bold 12px monospace';
      c.textAlign = 'center';
      c.lineWidth = 4;
      c.strokeText('开始挑战 →', X(4), Y(3.6));
      c.fillText('开始挑战 →', X(4), Y(3.6));
    }
    for (const e of g.enemies) {
      if (e.alive && e.state === 'attack') {
        const cfg = ENEMY[e.kind];
        if (isRanged(e) && e.t < cfg.start) {
          if (e.kind === 'shaman') {
            for (const offset of [-0.2, 0.2]) {
              this.aimLine(e, 1.1, cfg.lock, offset);
            }
          }
          this.aimLine(e, 1.1, cfg.lock || 24);
        }
        if (['boar', 'lancer'].includes(e.kind) && e.t < cfg.start) {
          const range = e.kind === 'boar' ? 5 : cfg.range;
          const left = e.dir > 0 ? e.x : e.x - range;
          rect(c, X(left), Y(e.y) - 7, X(range), 5, e.t > cfg.start - 12 ? '#ffcf92' : '#e8ba8a88');
        }
      }
    }
    this.drawSkillFields(g, frame);
    this.playerAimLine(g);
    const actors = [
      ...g.enemies
        .filter((e) => e.alive || (e.impact && g.frame - e.impact.frame < 14))
        .map((e) => ({ ...e, enemy: true })),
      { ...g.player, enemy: false },
    ].sort((a, b) => b.y - a.y);
    for (const a of actors) {
      this.actor(g, a, frame);
    }
    for (const a of g.projectiles) {
      c.save();
      c.translate(X(a.x), Y(a.y));
      c.rotate(Math.atan2(-a.vy, a.vx));
      if (a.visual === 'spore') {
        oval(c, -4, 0, 12, 7, '#ad8eb777');
        oval(c, 0, 0, 7, 7, a.owner === 'player' ? '#a1f6d1' : '#dfb3d4');
        rect(c, -2, -2, 4, 4, '#fff0ce');
      } else if (a.source === 'staff' || a.source === 'starburst') {
        oval(c, -7, 0, 20, 6, '#b9a1ef55');
        oval(c, 0, 0, 9, 9, '#8e9fe8');
        oval(c, 1, 0, 5, 5, '#f3e7ff');
      } else {
        rect(c, -15, -2, 23, 4, OUTLINE);
        rect(c, -12, -1, 22, 2, a.owner === 'player' ? '#c5fff2' : '#ffe1a3');
        poly(
          c,
          [
            [8, -5],
            [17, 0],
            [8, 5],
          ],
          a.owner === 'player' ? '#e9fff3' : '#fff2b8',
        );
      }
      c.restore();
    }
    this.effects(g);
    for (let i = 0; i < 24; i++) {
      const x = (i * 193 + frame * 0.17) % 1536;
      const y = (i * 89 + Math.sin(frame / 100 + i) * 19) % 720;
      rect(c, x, y, 3, 3, '#f8f4c259');
    }
    for (let i = 0; i < 6; i++) {
      const x = (i * 291 + frame * 0.5) % 1536;
      const y = (i * 129 + frame * 0.6) % 730;
      rect(c, x, y, 6, 3, '#bde79a88');
      rect(c, x + 3, y - 3, 3, 3, '#bde79a88');
    }
    c.restore();
    if (this.debug) {
      this.drawDebug(g);
    }
  }
  // 控制特效只读模拟状态，星域边界与实际半径相同。
  // 显示领域边界、定身和缓行状态，与模拟范围一致。
  drawSkillFields(g, frame) {
    const c = this.ctx;
    c.save();
    for (const f of g.skillFields) {
      c.beginPath();
      c.ellipse(X(f.x), Y(f.y + 0.9), X(f.radius), X(f.radius), 0, 0, Math.PI * 2);
      c.fillStyle = '#b49ae922';
      c.fill();
      c.strokeStyle = '#d2b5f5aa';
      c.lineWidth = 2;
      c.stroke();
    }
    for (const e of g.enemies) {
      if (e.alive) {
        if (g.frame < (e.rootUntil || 0)) {
          c.strokeStyle = '#9cd9a5';
          c.lineWidth = 3;
          c.beginPath();
          c.ellipse(X(e.x), Y(e.y) + 2, 22, 8, 0, 0, Math.PI * 2);
          c.stroke();
        } else if (g.frame < (e.moveSlowUntil || 0)) {
          c.fillStyle = '#bdf0d9';
          c.font = '11px monospace';
          c.textAlign = 'center';
          c.fillText('缓行', X(e.x), Y(e.y + 2.2));
        }
      }
    }
    c.restore();
  }
  // 绘制出口传送门及其开放状态。
  exit(g, frame) {
    const c = this.ctx;
    const x = X(30.5);
    const y = Y(1);
    if (g.exitOpen) {
      c.fillStyle = '#89e5d8aa';
      c.fillRect(x - 9, y - 126, 36, 126);
      c.fillStyle = '#d6ffde';
      c.fillRect(x + 3, y - 120, 6, 114);
      for (let i = 0; i < 7; i++) {
        rect(c, x - 9 + (i % 3) * 12, y - ((frame * 1.5 + i * 19) % 120), 3, 3, '#e3ffcf');
      }
    }
    c.font = 'bold 11px monospace';
    c.textAlign = 'center';
    c.strokeStyle = OUTLINE;
    c.lineWidth = 4;
    c.strokeText(g.exitOpen ? '入口开启' : '遗迹入口', x + 6, y - 155);
    c.fillStyle = g.exitOpen ? '#e2ffd7' : '#d1ddcd';
    c.fillText(g.exitOpen ? '入口开启' : '遗迹入口', x + 6, y - 155);
  }
  // 把角色或敌人状态转换为画面姿态与受击反馈。
  actor(g, a, frame) {
    if (a.kind === 'boss') {
      this.bossActor(g, a, frame);
      return;
    }
    const c = this.ctx;
    const x = X(a.x);
    const y = Y(a.y);
    const p = g.player;
    const action = a.enemy ? null : a.action;
    const cfg = a.enemy ? ENEMY[a.kind] : null;
    const wind = a.enemy && a.state === 'attack' && a.t < cfg.start;
    const moving = a.enemy
      ? a.state === 'idle' && Math.abs(p.x - a.x) < cfg.alert
      : Math.abs(a.vx) > 0.5;
    c.save();
    c.translate(Math.round(x / 3) * 3, Math.round(y / 3) * 3);
    oval(c, 0, 0, 18, 3, '#284e493f');
    const recoil = impactPose(a.impact, g.frame, a.enemy && !a.alive);
    c.translate(recoil.x * 3, recoil.y * 3);
    c.globalAlpha = recoil.alpha;
    if (
      !a.enemy &&
      p.protection > 0 &&
      p.flashUntil <= g.frame &&
      Math.floor(p.protection / 3) % 2 === 0
    ) {
      c.globalAlpha = 0.45;
    }
    c.scale(a.dir * SPRITE_SCALE, SPRITE_SCALE);
    c.rotate(recoil.angle * a.dir);
    const pose = {
      step: moving ? Math.sin(frame * 0.3) * 1.5 : 0,
      action,
      wind,
      active: a.enemy ? g.enemyActive(a) : g.active(action),
      shield: a.enemy && g.shielded(a),
    };
    if (!a.enemy) {
      const hero = this.heroSprite.getContext('2d');
      hero.clearRect(0, 0, 192, 128);
      hero.save();
      hero.translate(80, 100);
      drawHero(hero, heroPose(a, frame), action?.kind === 'heavy');
      hero.restore();
      if (a.flashUntil > g.frame) {
        hero.save();
        hero.globalCompositeOperation = 'source-in';
        rect(hero, 0, 0, 192, 128, '#fff0e4');
        hero.restore();
      }
      c.drawImage(this.heroSprite, -80, -100);
    } else if (a.flashUntil > g.frame) {
      const hit = this.hitSprite.getContext('2d');
      hit.clearRect(0, 0, 80, 48);
      hit.save();
      hit.translate(40, 44);
      drawEnemy(hit, a.kind, pose);
      hit.restore();
      hit.save();
      hit.globalCompositeOperation = 'source-in';
      rect(hit, 0, 0, 80, 48, '#fffdf2');
      hit.restore();
      c.drawImage(this.hitSprite, -40, -44);
    } else {
      drawEnemy(c, a.kind, pose);
    }
    c.restore();
    if (!a.enemy) {
      if (action?.kind === 'parry' && g.active(action)) {
        c.save();
        c.translate(x, Y(a.y + 0.9));
        c.scale(a.dir, 1);
        c.lineWidth = 5;
        c.strokeStyle = '#e8fff8';
        c.beginPath();
        c.arc(0, 0, 68, -Math.PI / 2, Math.PI / 2);
        c.stroke();
        c.strokeStyle = '#7af8dc';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 74, -1.3, 1.3);
        c.stroke();
        c.restore();
      }
      if (a.barrier) {
        c.strokeStyle = '#c1f4a3';
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(x, y - 45, 32, 54, 0, 0, Math.PI * 2);
        c.stroke();
      }
      c.textAlign = 'center';
      c.font = '10px monospace';
      c.lineWidth = 3;
      c.strokeStyle = OUTLINE;
      c.strokeText(CHARACTERS[a.character].name, x, y - 130);
      c.fillStyle = '#e4f8da';
      c.fillText(CHARACTERS[a.character].name, x, y - 130);
      return;
    }
    if (!a.alive) {
      return;
    }
    if (a.elite) {
      c.fillStyle = '#ffe298';
      c.font = 'bold 17px monospace';
      c.textAlign = 'center';
      c.fillText('♛', x, y - 150);
    }
    const top = Y(a.y + 2.2);
    c.textAlign = 'center';
    c.font = '10px monospace';
    c.strokeStyle = OUTLINE;
    c.lineWidth = 3;
    const label =
      { chaser: '林地斥候', archer: '遗迹弩手', shield: '石甲盾卫' }[a.kind] || cfg.name;
    c.strokeText(label, x, top - 4);
    c.fillStyle = '#fff2d4';
    c.fillText(label, x, top - 4);
    rect(c, x - 21, top + 2, 42, 5, OUTLINE);
    rect(c, x - 19, top + 3, (38 * a.hp) / a.maxHp, 3, '#ee9a87');
    if (wind) {
      const t = a.t / cfg.start;
      rect(c, x - 21, top - 19, 42, 5, OUTLINE);
      rect(c, x - 19, top - 18, 38 * t, 3, '#ffd47e');
      c.font = 'bold 18px monospace';
      c.strokeText('!', x, top - 25);
      c.fillStyle = t > 0.67 ? '#fff0c4' : '#ffcd79';
      c.fillText('!', x, top - 25);
    }
    if (a.stun > 0) {
      rect(c, x - 21, top - 17, 42, 5, OUTLINE);
      rect(c, x - 19, top - 16, (38 * a.stun) / a.stunMax, 3, '#ffe2a0');
      c.fillStyle = '#fff0b2';
      c.font = '11px monospace';
      c.fillText('✦ 失衡', x, top - 23);
    }
    if (this.debug) {
      c.fillStyle = '#fff';
      c.font = '10px monospace';
      c.fillText(`${a.index + 1} ${a.state} ${Math.floor(a.t)}`, x, top - 48);
    }
  }
  // 绘制与弹体同源的理论射程线和终点标记。
  playerAimLine(g) {
    const guide = shotGuide(g.player);
    if (!guide || g.phase === 'dead') {
      return;
    }
    const c = this.ctx;
    const heavy = guide.kind === 'heavy';
    const color = heavy ? '#ffe2a6' : '#bcfff0';
    const middle = Math.floor(guide.rays.length / 2);
    c.save();
    c.lineWidth = 2;
    for (const [i, ray] of guide.rays.entries()) {
      const x = X(ray.endX);
      const y = Y(ray.endY);
      c.setLineDash([9, 9]);
      c.strokeStyle = color + (i === middle ? 'aa' : '66');
      c.beginPath();
      c.moveTo(X(ray.x), Y(ray.y));
      c.lineTo(x, y);
      c.stroke();
      c.setLineDash([]);
      c.strokeStyle = color;
      c.beginPath();
      c.moveTo(x - ray.dy * 6, y - ray.dx * 6);
      c.lineTo(x + ray.dy * 6, y + ray.dx * 6);
      c.stroke();
      c.beginPath();
      c.arc(x, y, 3, 0, Math.PI * 2);
      c.stroke();
      if (i === middle) {
        const label = heavy ? '蓄力极限' : '轻射极限';
        c.font = '11px monospace';
        c.textAlign = 'center';
        c.lineWidth = 4;
        c.strokeStyle = OUTLINE;
        c.strokeText(label, x, y - 13);
        c.fillStyle = color;
        c.fillText(label, x, y - 13);
        c.lineWidth = 2;
      }
    }
    c.restore();
  }
  // 绘制敌方远程锁定前后的瞄准提示。
  aimLine(e, height, lock, offset = 0) {
    const c = this.ctx;
    const y = e.y + height;
    const angle = Math.atan2(e.aim.y - y, e.aim.x - e.x) + offset;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const len = 1;
    const locked = e.t >= lock;
    c.setLineDash(locked ? [] : [7, 8]);
    c.strokeStyle = locked ? '#ffb35bea' : '#f2dfba88';
    c.lineWidth = locked ? 3 : 2;
    c.beginPath();
    c.moveTo(X(e.x), Y(y));
    c.lineTo(X(e.x + (dx / len) * 32), Y(y + (dy / len) * 32));
    c.stroke();
    c.setLineDash([]);
  }
  // 绘制房间平台装饰和星泉可交互状态。
  exploration(g, frame) {
    if (!g.options.room || g.boss) {
      return;
    }
    const c = this.ctx;
    const prop = (id, x, y, size = 48) => {
      const im = this.props.get(id);
      if (im) {
        c.drawImage(im, Math.round(x - size / 2), Math.round(y - size), size, size);
      }
    };
    prop(88, X(3.3), Y(1));
    prop(130, X(29.1), Y(1));
    for (const p of g.platforms) {
      prop(124, X(p.left + 0.4), Y(p.y), 36);
      prop(128, X(p.right - 0.5), Y(p.y), 30);
    }
    c.textAlign = 'center';
    c.font = '11px monospace';
    c.fillStyle = '#fff2cb';
    c.strokeStyle = OUTLINE;
    c.lineWidth = 4;
    c.strokeText('A D 行进 · 空格跃上高台', X(4), Y(2.5));
    c.fillText('A D 行进 · 空格跃上高台', X(4), Y(2.5));
    const s = g.shrine;
    if (!s) {
      return;
    }
    const x = X(s.x);
    const y = Y(s.y);
    oval(c, x, y - 12, 35, 10, '#6bcdbd55');
    rect(c, x - 24, y - 15, 48, 15, '#516e78');
    rect(c, x - 19, y - 14, 38, 5, '#b9cfbc');
    poly(
      c,
      [
        [x, y - 68],
        [x + 14, y - 45],
        [x, y - 25],
        [x - 14, y - 45],
      ],
      s.used ? '#6a9693' : '#a2f3df',
    );
    rect(c, x - 3, y - 59, 5, 24, s.used ? '#7cb5a2' : '#f0ffdc');
    if (!s.used) {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + frame / 65;
        rect(c, x + Math.cos(a) * 26, y - 45 + Math.sin(a) * 14, 3, 3, '#dcffd8');
      }
    }
    const near = Math.abs(g.player.x - s.x) < 1.25 && Math.abs(g.player.y - s.y) < 0.1;
    const text = s.used
      ? '星泉已静息'
      : near
        ? 'G / 手柄 LT 祈愿'
        : '支路星泉 · 护势 +1 / 专注 +40';
    c.strokeText(text, x, y - 94);
    c.fillText(text, x, y - 94);
    for (const [i, p] of g.platforms.entries()) {
      if (i === 0) {
        continue;
      }
      const prev = g.platforms[i - 1];
      for (let n = 1; n < 5; n++) {
        const t = n / 5;
        const xx = (prev.right - 0.7) * (1 - t) + (p.left + 0.6) * t;
        const yy = prev.y * (1 - t) + p.y * t + Math.sin(t * Math.PI) * 1.2;
        rect(c, X(xx) - 2, Y(yy) - 2, 4, 4, '#f8e0a399');
      }
    }
  }
  // 调用首领预警绘制入口。
  bossTelegraph(g) {
    drawBossTelegraph.call(this, g);
  }
  // 调用首领专属绘制入口。
  bossActor(g, b, frame) {
    drawBoss.call(this, g, b, frame);
  }
  // 绘制技能和命中粒子，防御数字来自实际收益事件。
  effects(g) {
    const c = this.ctx;
    for (const e of g.events) {
      const age = g.frame - e.frame;
      if (age < 0 || age > 27) {
        continue;
      }
      if (e.type === 'skill') {
        const s = SKILLS[e.text];
        const x = X(e.x);
        const y = Y(e.y);
        c.save();
        c.globalAlpha = 1 - age / 28;
        c.strokeStyle = s.kind === 'heal' ? '#a8f0a5' : '#c9bbf6';
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(x, y, 20 + age * (s.kind === 'area' ? 6 : 2), 18 + age * 0.6, 0, 0, Math.PI * 2);
        c.stroke();
        c.fillStyle = '#f5e6bc';
        c.font = '13px monospace';
        c.textAlign = 'center';
        c.fillText(s.name, x, y - 115 - age);
        c.restore();
        continue;
      }
      if (!['hit', 'kill', 'break', 'block', 'parry', 'hurt', 'evade'].includes(e.type)) {
        continue;
      }
      const color = {
        hit: '#fff4d7',
        kill: '#e7ffc7',
        break: '#ffe093',
        block: '#d9edff',
        parry: '#b7ffea',
        hurt: '#f59d98',
        evade: '#9be8ed',
      }[e.type];
      const random = rng(e.frame * 199 + e.x * 17);
      const x = X(e.x);
      const y = Y(e.y);
      c.globalAlpha = Math.max(0, 1 - age / 27);
      if (['hit', 'kill', 'hurt', 'break'].includes(e.type) && age < 7) {
        const size = (e.type === 'break' ? 25 : 18) * (1 - age / 8);
        c.save();
        c.translate(x, y);
        c.rotate(Math.PI / 4);
        poly(
          c,
          [
            [-size, -2],
            [-3, -3],
            [-2, -size],
            [2, -size],
            [3, -3],
            [size, -2],
            [size, 2],
            [3, 3],
            [2, size],
            [-2, size],
            [-3, 3],
            [-size, 2],
          ],
          color,
        );
        rect(c, -3, -3, 6, 6, '#fffef1');
        c.restore();
      }
      for (let i = 0; i < 10; i++) {
        const angle = random() * Math.PI * 2;
        const speed = 2 + random() * 6;
        rect(
          c,
          x + Math.cos(angle) * age * speed * 0.45,
          y + Math.sin(angle) * age * speed * 0.45 + age * 0.4,
          3,
          3,
          color,
        );
      }
      if (['break', 'parry', 'block', 'evade'].includes(e.type)) {
        c.font = 'bold 13px monospace';
        c.textAlign = 'center';
        c.lineWidth = 3;
        c.strokeStyle = OUTLINE;
        const gain = Number(e.text) || 15;
        const text = {
          break: '破盾!',
          parry: `招架 +${gain}`,
          block: '格挡',
          evade: `闪避 +${gain}`,
        }[e.type];
        const labelY = y - (e.type === 'break' ? 102 : 86) - age * 0.8;
        c.strokeText(text, x, labelY);
        c.fillStyle = color;
        c.fillText(text, x, labelY);
      }
      c.globalAlpha = 1;
    }
  }
  // 绘制真实受击框与实体墙用于诊断。
  drawDebug(g) {
    const c = this.ctx;
    const action = g.player.action;
    const move = action && g.moves[action.kind];
    if (move?.range && g.active(action)) {
      const previous = action.previousPosition?.t === action.t ? action.previousPosition : g.player;
      c.save();
      const envelope = meleeAttackEnvelope(g.player, move, action, previous);
      c.beginPath();
      c.rect(
        X(envelope.left),
        Y(envelope.top),
        X(envelope.right - envelope.left),
        X(envelope.top - envelope.bottom),
      );
      c.clip();
      c.fillStyle = '#72f1d025';
      for (const polygon of meleeSweepPolygons(g.player, move, action, previous)) {
        c.beginPath();
        polygon.forEach((p, i) => (i ? c.lineTo(X(p.x), Y(p.y)) : c.moveTo(X(p.x), Y(p.y))));
        c.closePath();
        c.fill();
      }
      c.strokeStyle = '#72f1d0';
      c.lineWidth = 3;
      c.beginPath();
      for (const segment of meleeSweepSegments(g.player, move, action, previous)) {
        c.moveTo(X(segment.x0), Y(segment.y0));
        c.lineTo(X(segment.x1), Y(segment.y1));
      }
      c.stroke();
      c.restore();
    }
    c.lineWidth = 1;
    c.strokeStyle = '#89ffe6';
    c.strokeRect(X(g.player.x - 0.35), Y(g.player.y + 1.8), X(0.7), X(1.8));
    for (const e of g.enemies) {
      if (e.alive) {
        const box = hurtbox(e);
        c.strokeStyle = '#ffdb87';
        c.strokeRect(X(box.left), Y(box.top), X(box.right - box.left), X(box.top - box.bottom));
      }
    }
    c.strokeStyle = '#fff';
    c.strokeRect(
      X(g.wall.left),
      Y(g.wall.top),
      X(g.wall.right - g.wall.left),
      X(g.wall.top - g.wall.bottom),
    );
  }
}

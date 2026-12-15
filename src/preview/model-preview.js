// 预览只从源模块读取模型、动作与参数，不创建Game、不读取游戏存档。
import { WEAPONS, movesFor } from '../weapons/weapons-index.js';
import { CHARACTERS } from '../characters/characters-index.js';
import { drawWeapon } from '../weapons/shared/weapon-visuals.js';
import { motionFor } from '../weapons/shared/weapon-motion.js';
import { heroPose, drawHero } from '../characters/characters-visual-index.js';
import { characterVisualFor } from '../characters/shared/character-visuals.js';

const $ = (id) => document.getElementById(id);
const actionNames = {
  idle: '待机',
  run: '奔跑',
  rise: '跃起',
  fall: '下落',
  light1: '轻击一段',
  light2: '轻击二段',
  heavy: '重击',
  air: '空中攻击',
  parry: '招架',
  dodge: '翻滚',
  hurt: '受击',
  cast: '施法姿态',
};
const base = new URL('../', import.meta.url);
const weaponLink = (id) => new URL(`weapons/${id}/preview.html`, base).pathname;
const characterLink = (id) => new URL(`characters/${id}/preview.html`, base).pathname;
const overviewLink = new URL('./index.html', import.meta.url).pathname;

function element(tag, properties = {}, text) {
  const node = document.createElement(tag);
  Object.assign(node, properties);
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function navigation(config) {
  const nav = element('nav', { className: 'navigation', ariaLabel: '模型目录' });
  const links = [
    ['全部模型', overviewLink],
    ['武器总览', new URL('../weapons/preview.html', import.meta.url).pathname],
    ['人物总览', new URL('../characters/preview.html', import.meta.url).pathname],
    ...Object.entries(WEAPONS).map(([id, w]) => [w.name, weaponLink(id)]),
    ...Object.entries(CHARACTERS).map(([id, c]) => [c.name, characterLink(id)]),
  ];
  for (const [label, href] of links) {
    const link = element('a', { href }, label);
    if (href === location.pathname) {
      link.setAttribute('aria-current', 'page');
    }
    nav.append(link);
  }
  return nav;
}

function paintBackground(context, width, height, theme, grid, scale, originX, originY) {
  context.clearRect(0, 0, width, height);
  context.fillStyle = theme === 'light' ? '#e7e3d6' : '#1c2d35';
  context.fillRect(0, 0, width, height);
  if (theme === 'checker') {
    context.fillStyle = '#2b4049';
    for (let y = 0; y < height; y += 16) {
      for (let x = 0; x < width; x += 16) {
        if ((x / 16 + y / 16) % 2 === 0) {
          context.fillRect(x, y, 16, 16);
        }
      }
    }
  }
  if (grid) {
    context.strokeStyle = theme === 'light' ? '#c7c7bb' : '#354b54';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = originX % (scale * 4); x < width; x += scale * 4) {
      context.moveTo(x + 0.5, 0);
      context.lineTo(x + 0.5, height);
    }
    for (let y = originY % (scale * 4); y < height; y += scale * 4) {
      context.moveTo(0, y + 0.5);
      context.lineTo(width, y + 0.5);
    }
    context.stroke();
  }
  context.strokeStyle = theme === 'light' ? '#9d936b' : '#718c8c';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(0, originY + 0.5);
  context.lineTo(width, originY + 0.5);
  context.stroke();
}

function poseFor(state) {
  const moves = movesFor(state.weapon);
  const move = moves[state.action];
  const player = {
    weapon: state.weapon,
    character: state.character,
    dir: state.direction,
    x: state.frame / 12,
    vx: 0,
    vy: 0,
    grounded: true,
  };
  if (state.action === 'run') {
    player.vx = 7 * state.direction;
  }
  if (state.action === 'rise' || state.action === 'fall' || state.action === 'air') {
    player.grounded = false;
    player.vy = state.action === 'fall' ? -8 : 8;
  }
  if (state.action === 'cast') {
    player.castTime = 16 - (state.frame % 16);
  }
  if (move) {
    player.action = { kind: state.action, t: state.frame, dir: state.direction };
  }
  return heroPose(player, state.frame);
}

function options(select, entries) {
  for (const [value, label] of entries) {
    select.append(element('option', { value }, label));
  }
}

function field(label, id, entries) {
  const wrapper = element('div', { className: 'field' });
  const select = element('select', { id });
  wrapper.append(element('label', { htmlFor: id }, label), select);
  options(select, entries);
  return wrapper;
}

export function mountPreview(config) {
  const app = $('preview-app');
  app.replaceChildren();
  app.append(navigation(config));
  if (config.kind === 'gallery') {
    return mountGallery(config, app);
  }

  const query = new URLSearchParams(location.search);
  const state = {
    character: config.kind === 'character' ? config.id : query.get('character') || 'wanderer',
    weapon: config.kind === 'weapon' ? config.id : query.get('weapon') || 'blade',
    action: query.get('action') || 'idle',
    frame: Number(query.get('frame')) || 0,
    direction: query.get('direction') === '-1' ? -1 : 1,
    scale: Number(query.get('scale')) || 4,
    theme: query.get('theme') || 'dark',
    grid: query.get('grid') === '1',
    playing: query.get('play') === '1',
    isolated: query.get('isolated') === '1',
  };
  if (!CHARACTERS[state.character]) {
    state.character = 'wanderer';
  }
  if (!WEAPONS[state.weapon]) {
    state.weapon = 'blade';
  }
  if (!actionNames[state.action]) {
    state.action = 'idle';
  }
  if (![1, 2, 3, 4, 6].includes(state.scale)) {
    state.scale = 4;
  }
  const title = config.kind === 'weapon' ? WEAPONS[config.id].name : CHARACTERS[config.id].name;
  $('page-title').textContent = title + ' · 模型预览';
  document.title = title + ' · 0.7.0模型预览';
  const controls = element('section', { className: 'controls', ariaLabel: '预览设置' });
  controls.append(
    field(
      '人物',
      'character',
      Object.entries(CHARACTERS).map(([id, c]) => [id, c.name]),
    ),
    field(
      '武器',
      'weapon',
      Object.entries(WEAPONS).map(([id, w]) => [id, w.name]),
    ),
    field('动作', 'action', Object.entries(actionNames)),
    field(
      '像素倍率',
      'scale',
      [1, 2, 3, 4, 6].map((n) => [String(n), n + '×']),
    ),
  );
  controls.append(
    field('朝向', 'direction', [
      ['1', '向右'],
      ['-1', '向左'],
    ]),
    field('背景', 'theme', [
      ['dark', '深色'],
      ['light', '浅色'],
      ['checker', '透明棋盘'],
    ]),
  );
  const checks = element('div', { className: 'field inline' });
  for (const [id, label, checked] of [
    ['grid', '像素网格', state.grid],
    ['isolated', '武器单独朝上', state.isolated],
  ]) {
    const box = element('input', { type: 'checkbox', id, checked });
    const text = element('label', { htmlFor: id }, label);
    text.prepend(box);
    checks.append(text);
  }
  controls.append(checks);
  const timeline = element('div', { className: 'timeline' });
  timeline.append(
    element('button', { id: 'play', type: 'button' }),
    element('button', { id: 'previous-frame', type: 'button' }, '上一帧'),
    element('button', { id: 'next-frame', type: 'button' }, '下一帧'),
    element('input', { type: 'range', id: 'frame', min: '0', step: '1', ariaLabel: '动作帧' }),
    element('output', { id: 'frame-label' }),
  );
  controls.append(timeline);
  app.append(controls);
  const panels = element('section', { className: 'canvas-grid' });
  for (const [id, label, note] of [
    ['weapon-canvas', '武器本体', '直接调用当前武器的 drawWeapon；原点十字标记主握位置。'],
    [
      'character-canvas',
      '人物与武器动作',
      '直接调用游戏的 heroPose 和 drawHero，保持实际握点和遮挡。',
    ],
  ]) {
    const panel = element('article', { className: 'model-panel' });
    const scroll = element('div', { className: 'canvas-scroll' });
    panel.append(element('h2', {}, label));
    scroll.append(
      element('canvas', {
        id,
        className: 'model-canvas',
        width: 560,
        height: 360,
        ariaLabel: label,
      }),
    );
    panel.append(scroll, element('p', { className: 'canvas-note' }, note));
    panels.append(panel);
  }
  if (config.kind === 'character') {
    panels.prepend(panels.lastChild);
  }
  app.append(panels);
  const details = element('details', { className: 'details' });
  details.append(element('summary', {}, '查看引用的源文件与当前模型参数'));
  const sources = element('div', { className: 'source-links' });
  for (const [label, file] of Object.entries(config.sources)) {
    sources.append(
      element(
        'a',
        { href: new URL(file, location.href).pathname, target: '_blank', rel: 'noopener' },
        label + ' · ' + file,
      ),
    );
  }
  sources.append(
    element(
      'a',
      {
        href: new URL('../characters/shared/character-body.js', import.meta.url).pathname,
        target: '_blank',
        rel: 'noopener',
      },
      '人物骨架绘制',
    ),
    element(
      'a',
      {
        href: new URL('../characters/shared/character-motion.js', import.meta.url).pathname,
        target: '_blank',
        rel: 'noopener',
      },
      '人物动作姿态',
    ),
  );
  details.append(sources, element('pre', { id: 'parameters' }));
  app.append(details);

  function totalFrames() {
    return movesFor(state.weapon)[state.action]?.end || 60;
  }
  function saveState() {
    const url = new URL(location.href);
    for (const [key, value] of Object.entries(state)) {
      url.searchParams.set(
        key === 'playing' ? 'play' : key,
        String(typeof value === 'boolean' ? Number(value) : value),
      );
    }
    history.replaceState(null, '', url);
  }
  function syncControls() {
    for (const id of ['character', 'weapon', 'action', 'scale', 'direction', 'theme']) {
      $(id).value = String(state[id]);
    }
    $('grid').checked = state.grid;
    $('isolated').checked = state.isolated;
    $('character').disabled = config.kind === 'character';
    $('weapon').disabled = config.kind === 'weapon';
    state.frame = Math.max(0, Math.min(totalFrames() - 1, Math.floor(state.frame)));
    $('frame').max = String(totalFrames() - 1);
    $('frame').value = String(state.frame);
    $('play').textContent = state.playing ? '暂停' : '播放';
    $('play').setAttribute('aria-pressed', String(state.playing));
    const move = movesFor(state.weapon)[state.action];
    $('frame-label').textContent = `${state.frame} / ${totalFrames() - 1} 帧`;
    $('parameters').textContent = JSON.stringify(
      {
        人物: state.character,
        武器: state.weapon,
        外观: config.kind === 'weapon' ? config.weaponVisual : characterVisualFor(state.character),
        动作姿态: config.kind === 'weapon' ? config.weaponMotion : motionFor(state.weapon),
        当前动作: move || state.action,
      },
      null,
      2,
    );
  }
  function draw() {
    const pose = poseFor(state);
    for (const kind of ['weapon', 'character']) {
      const canvas = $(kind + '-canvas');
      const c = canvas.getContext('2d');
      const width = Math.max(480, state.scale * 140);
      const height = Math.max(320, state.scale * 100);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const originX = Math.round(width * 0.45);
      const originY = Math.round(kind === 'character' ? height * 0.78 : height * 0.55);
      c.imageSmoothingEnabled = false;
      paintBackground(c, width, height, state.theme, state.grid, state.scale, originX, originY);
      c.save();
      c.translate(originX, originY);
      c.scale(state.scale * state.direction, state.scale);
      if (kind === 'character') {
        drawHero(c, pose, state.action === 'heavy');
      } else {
        c.rotate(state.isolated ? (state.weapon === 'bow' ? 0 : -Math.PI / 2) : pose.sword);
        // 单武器页直接调用该目录导出的函数；切换配装时使用游戏的派发表。
        const render = config.kind === 'weapon' ? config.drawWeapon : drawWeapon;
        render(c, pose);
      }
      c.restore();
      if (kind === 'weapon') {
        c.strokeStyle = '#edc985';
        c.beginPath();
        c.moveTo(originX - 5, originY);
        c.lineTo(originX + 5, originY);
        c.moveTo(originX, originY - 5);
        c.lineTo(originX, originY + 5);
        c.stroke();
      }
    }
    $('frame').value = String(state.frame);
    $('frame-label').textContent = `${state.frame} / ${totalFrames() - 1} 帧`;
  }
  for (const id of ['character', 'weapon', 'action', 'scale', 'direction', 'theme']) {
    $(id).addEventListener('change', () => {
      state[id] = ['scale', 'direction'].includes(id) ? Number($(id).value) : $(id).value;
      if (id === 'action' || id === 'weapon') {
        state.frame = 0;
      }
      syncControls();
      draw();
      saveState();
    });
  }
  for (const id of ['grid', 'isolated']) {
    $(id).addEventListener('change', () => {
      state[id] = $(id).checked;
      draw();
      saveState();
    });
  }
  $('frame').addEventListener('input', () => {
    state.playing = false;
    state.frame = Number($('frame').value);
    syncControls();
    draw();
    saveState();
  });
  function toggle() {
    state.playing = !state.playing;
    syncControls();
    saveState();
  }
  $('play').addEventListener('click', toggle);
  for (const [id, delta] of [
    ['previous-frame', -1],
    ['next-frame', 1],
  ]) {
    $(id).addEventListener('click', () => {
      state.playing = false;
      state.frame = (state.frame + delta + totalFrames()) % totalFrames();
      syncControls();
      draw();
      saveState();
    });
  }
  document.addEventListener('keydown', (event) => {
    if (event.code === 'Space' && !['INPUT', 'SELECT', 'BUTTON'].includes(event.target.tagName)) {
      event.preventDefault();
      toggle();
    }
  });
  let previous = 0;
  let accumulator = 0;
  function tick(time) {
    const delta = previous ? Math.min(time - previous, 100) : 0;
    previous = time;
    if (state.playing && !document.hidden) {
      accumulator += delta;
      while (accumulator >= 1000 / 60) {
        state.frame = (state.frame + 1) % totalFrames();
        accumulator -= 1000 / 60;
      }
      draw();
    } else {
      accumulator = 0;
    }
    requestAnimationFrame(tick);
  }
  syncControls();
  draw();
  requestAnimationFrame(tick);
  document.documentElement.dataset.previewReady = 'true';
  return { saveState };
}

function mountGallery(config, app) {
  const filter = config.filter || 'all';
  const groups =
    filter === 'weapons'
      ? [['weapons', WEAPONS]]
      : filter === 'characters'
        ? [['characters', CHARACTERS]]
        : [
            ['weapons', WEAPONS],
            ['characters', CHARACTERS],
          ];
  for (const [kind, items] of groups) {
    app.append(
      element('h2', { className: 'group-title' }, kind === 'weapons' ? '六把武器' : '三个人物'),
    );
    const gallery = element('section', { className: 'gallery' });
    for (const [id, data] of Object.entries(items)) {
      const card = element('a', {
        className: 'model-card',
        href: kind === 'weapons' ? weaponLink(id) : characterLink(id),
      });
      const canvas = element('canvas', { width: 320, height: 220, ariaLabel: data.name + '模型' });
      const c = canvas.getContext('2d');
      c.imageSmoothingEnabled = false;
      const originY = kind === 'weapons' ? 150 : 170;
      paintBackground(c, 320, 220, 'dark', false, 3, 150, originY);
      c.save();
      c.translate(150, originY);
      c.scale(3, 3);
      if (kind === 'weapons') {
        c.rotate(id === 'bow' ? 0 : -Math.PI / 2);
        drawWeapon(c, { weapon: id, cast: 0 });
      } else {
        drawHero(
          c,
          heroPose({ character: id, weapon: 'blade', grounded: true, dir: 1, x: 0, vx: 0 }, 0),
        );
      }
      c.restore();
      card.append(canvas, element('h2', {}, data.name), element('p', {}, '查看模型、动作与源码'));
      gallery.append(card);
    }
    app.append(gallery);
  }
  $('page-title').textContent =
    filter === 'weapons'
      ? '武器模型总览'
      : filter === 'characters'
        ? '人物模型总览'
        : '人物与武器 · 模型总览';
  document.documentElement.dataset.previewReady = 'true';
  return { saveState() {} };
}

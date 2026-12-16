// 网页启动与事件绑定、营地配置、暂停/地图/指南和战斗事件提示。
import { createResultsUI } from '../ui/results/results-ui.js';
import { createHudUI } from '../ui/hud/hud-ui.js';
import { createAtlasUI } from '../ui/atlas/atlas-ui.js';
import { createCampUI } from '../ui/camp/camp-ui.js';
import { createSaveManagerUI } from '../ui/save/save-manager-ui.js';
import { createGameLoop } from './game-loop.js';
import { Game } from '../combat/combat-controller.js';
import { hitsForLevels } from '../combat/combat-constants.js';
import { WEAPONS } from '../weapons/weapons-index.js';
import { Session } from './game-session.js';
import { defaultProfile, loadProfile } from '../save/save-profile.js';
import { readProfile } from '../save/save-storage.js';
import { Input } from '../core/core-input.js';
import { Renderer } from '../rendering/scene-renderer.js';
import { Audio } from '../core/core-audio.js';
import { DEBUG_CONFIG } from '../core/core-debug.js';
import { SKILLS } from '../characters/characters-index.js';
import { QUALITIES } from '../weapons/weapon-qualities.js';
import { collectionCount, ownedQuality } from '../weapons/weapon-collection.js';
import { learnTalent, resetTalents } from '../characters/shared/character-talent-purchases.js';
const $ = (id) => document.getElementById(id);
const canvas = $('game');
const input = new Input(canvas);
const renderer = new Renderer(canvas);
const audio = new Audio();
const debugSettings = { ...DEBUG_CONFIG };
if (new URLSearchParams(location.search).get('debug') === '0') {
  debugSettings.enabled = false;
}
const debugFields = [
  ['dev-mode', 'enabled'],
  ['dev-invincible', 'invincible'],
  ['dev-focus', 'infiniteFocus'],
  ['dev-cooldowns', 'noCooldowns'],
  ['debug', 'showHitboxes'],
];
let game = new Game({ debug: debugSettings });
let session = null;
let profile = defaultProfile();
let selectedWeapon = 'blade';
try {
  profile = loadProfile(readProfile());
} catch {}
selectedWeapon = profile.loadout.weapon;
let selectedCharacter = profile.loadout.character;
let selectedQuality = profile.loadout.quality;
let previewWeapon = selectedWeapon;
let started = false;
let helpReturn = 'menu';
let handledEventIds = new Set();
let toastUntil = 0;
let visualFrame = 0;
let panelStage = null;
let savedSession = null;
let shownDeaths = 0;
let previousMenu = {};
const testMode = new URLSearchParams(location.search).has('test');

// getter 始终读取当前战斗与档案；切房、复起和结算后不会持有旧引用。
// 每个界面仅接收实际使用的状态；状态写入通过具名回调返回入口。
const { refreshCollection, saveCamp, renderCamp, openCamp, closeCamp } = createCampUI({
  $,
  renderer,
  input,
  get game() {
    return game;
  },
  get profile() {
    return profile;
  },
  get selectedWeapon() {
    return selectedWeapon;
  },
  get selectedQuality() {
    return selectedQuality;
  },
  get selectedCharacter() {
    return selectedCharacter;
  },
  get previewWeapon() {
    return previewWeapon;
  },
  get started() {
    return started;
  },
  setPreviewWeapon(value) {
    previewWeapon = value;
  },
});
const saveManager = createSaveManagerUI({
  $,
  input,
  get profile() {
    return profile;
  },
  get started() {
    return started;
  },
  toast,
  setActiveProfile(value) {
    profile = loadProfile(JSON.stringify(value));
    selectedWeapon = profile.loadout.weapon;
    selectedCharacter = profile.loadout.character;
    selectedQuality = profile.loadout.quality;
    previewWeapon = selectedWeapon;
    refreshCollection();
  },
});
const { renderAtlas } = createAtlasUI({
  $,
  get game() {
    return game;
  },
  get session() {
    return session;
  },
});
const { updateHud } = createHudUI({
  $,
  renderer,
  input,
  get game() {
    return game;
  },
  get session() {
    return session;
  },
  get profile() {
    return profile;
  },
  get started() {
    return started;
  },
});
const { showNode, showResult } = createResultsUI({
  $,
  input,
  refreshCollection,
  get session() {
    return session;
  },
  get savedSession() {
    return savedSession;
  },
  setProfile(value) {
    profile = value;
  },
  markSessionSaved(value) {
    savedSession = value;
  },
});
// 显示短时提示，按实际时间控制消失。
function toast(text, duration = 1800) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  toastUntil = performance.now() + duration;
}
// 清理输入后恢复画布焦点并解锁音频。
function focusCanvas() {
  input.clear();
  canvas.focus({ preventScroll: true });
  audio.unlock();
}

let mapReturn = null;
let mapPaused = false;
// 记住原面板与暂停状态，然后打开地图。
function openMap() {
  if (!started) {
    toast('出征后可查看远征地图');
    return;
  }
  mapReturn =
    [...document.querySelectorAll('.overlay')].find((el) => !el.classList.contains('hidden'))?.id ||
    null;
  mapPaused = game.paused;
  if (mapReturn) {
    $(mapReturn).classList.add('hidden');
  }
  game.paused = true;
  input.clear();
  renderAtlas();
  $('map-dialog').classList.remove('hidden');
  $('map-close').focus();
}
// 返回打开地图前的面板和暂停状态。
function closeMap() {
  $('map-dialog').classList.add('hidden');
  if (mapReturn) {
    $(mapReturn).classList.remove('hidden');
  }
  game.paused = mapPaused;
  input.clear();
  gameLoop.reset();
  if (!game.paused) {
    focusCanvas();
  }
}

$('map-button').onclick = () => {
  if (!$('map-dialog').classList.contains('hidden')) {
    closeMap();
  } else {
    openMap();
  }
};
$('map-close').onclick = closeMap;
// 按当前装备开始训练或远征，并同步入口界面。
function startGame(training = false) {
  if (!ownedQuality(profile, previewWeapon, selectedQuality) || previewWeapon !== selectedWeapon) {
    toast('先带出对应武器收藏，达到100点后可装备');
    return;
  }
  const loadout = {
    weapon: selectedWeapon,
    quality: selectedQuality,
    character: selectedCharacter,
    characterConfig: profile.characters[selectedCharacter],
    debug: debugSettings,
  };
  session = training
    ? null
    : new Session({ ...loadout, difficulty: $('difficulty').value, profile });
  game = session ? session.game : new Game(loadout);
  panelStage = null;
  shownDeaths = 0;
  handledEventIds.clear();
  started = true;
  game.paused = false;
  $('menu').classList.add('hidden');
  document.querySelector('.stage').classList.remove('menu-open');
  $('apply').classList.toggle('hidden', !training);
  $('training-camp').classList.toggle('hidden', !training);
  for (const id of ['dungeon-level', 'weapon-level', 'boon', 'training']) {
    $(id).disabled = !training;
  }
  $('retry-button').innerHTML = training ? '<kbd>R</kbd> 重开' : '<kbd>R</kbd> 复起（计死亡）';
  $('pause-description').textContent = training
    ? '战斗已暂停。调整配置会开始新的一轮。'
    : '出征武器、等级与构筑已锁定。R 主动重试同样计死亡并消耗复起。';
  renderer.updatePortrait(selectedCharacter);
  focusCanvas();
  syncSession();
  toast(
    training ? '单房训练 · 无限重试，不发永久奖励' : '第 1 层 · 三房后抽取武器；整备点可撤离',
    2800,
  );
}
// 结束当前界面流程并恢复主菜单预览。
function toCamp() {
  started = false;
  session = null;
  game = new Game({ debug: debugSettings });
  handledEventIds.clear();
  panelStage = null;
  for (const id of [
    'pause-dialog',
    'help-dialog',
    'node-dialog',
    'result-dialog',
    'map-dialog',
    'save-dialog',
    'save-confirm-dialog',
  ]) {
    $(id).classList.add('hidden');
  }
  $('menu').classList.remove('hidden');
  document.querySelector('.stage').classList.add('menu-open');
  input.clear();
  refreshCollection();
  $('start').focus();
}
// 切换暂停面板并清空输入积累。
function pause(show = true) {
  if (!started || (session && ['node', 'checkpoint', 'result'].includes(session.run.stage))) {
    return;
  }
  game.paused = show;
  $('pause-dialog').classList.toggle('hidden', !show);
  $('help-dialog').classList.add('hidden');
  input.clear();
  gameLoop.reset();
  if (show) {
    $('recent-log').textContent = recentLog();
    $('resume').focus();
  } else {
    focusCanvas();
  }
}
// 记录返回位置后打开指南。
function showHelp() {
  if (!$('map-dialog').classList.contains('hidden')) {
    closeMap();
  }
  helpReturn = !$('camp-dialog').classList.contains('hidden')
    ? 'camp'
    : !started
      ? 'menu'
      : !$('node-dialog').classList.contains('hidden')
        ? 'node'
        : !$('result-dialog').classList.contains('hidden')
          ? 'result'
          : game.paused
            ? 'pause'
            : 'play';
  game.paused = true;
  for (const id of ['pause-dialog', 'node-dialog', 'result-dialog', 'camp-dialog']) {
    $(id).classList.add('hidden');
  }
  $('help-dialog').classList.remove('hidden');
  input.clear();
  $('close-help').focus();
}
// 关闭指南并回到原界面。
function closeHelp() {
  $('help-dialog').classList.add('hidden');
  if (helpReturn === 'node' || helpReturn === 'result' || helpReturn === 'camp') {
    $(`${helpReturn}-dialog`).classList.remove('hidden');
  } else if (helpReturn === 'pause') {
    pause(true);
  } else if (helpReturn === 'play') {
    pause(false);
  } else {
    game.paused = false;
  }
}
// 按训练或远征规则主动重试。
function retry() {
  if (session) {
    if (!['combat', 'boss'].includes(session.run.stage)) {
      return;
    }
    session.retry();
    game = session.game;
    syncSession();
    if (session.run.stage !== 'result') {
      focusCanvas();
    }
  } else {
    game.reset('manual-retry');
    handledEventIds.clear();
    input.clear();
    toast('房间已重置 · 护势与专注恢复');
  }
}
// 汇总最近受击来源用于暂停诊断。
function recentLog() {
  const all = [...game.history, game.log];
  const last = all.flatMap((l) => l.hits.map((h) => `第${l.attempt}次：${h.source} [${h.attack}]`));
  return last.length
    ? `最近受击：${last.slice(-3).join(' / ')}`
    : '暂无受击。按 Tab 查看动作与敌人应对。';
}
// 根据副本和武器等级更新普通敌人命中提示。
function refreshHint() {
  const d = Number($('dungeon-level').value) || 20;
  const w = Number($('weapon-level').value) || 20;
  $('config-hint').textContent =
    `普通敌人本体：${hitsForLevels(d, w)} 次有效命中 · 盾卫需先创造窗口`;
}

// 同步当前房间引用、死亡提示及整备/结算面板。
function syncSession() {
  if (!session) {
    return;
  }
  if (game !== session.game) {
    game = session.game;
    handledEventIds.clear();
  }
  const r = session.run;
  if (r.deaths.length > shownDeaths) {
    shownDeaths = r.deaths.length;
    handledEventIds.clear();
    toast(
      `势尽 · ${r.deaths.at(-1).source} · ${r.stage === 'result' ? '复起耗尽' : `已复起，剩余 ${r.revives} 次`}${r.difficulty === 'hard' ? ' · 未结算奖励已清空' : ''}`,
      3200,
    );
  }
  if (panelStage !== r.stage) {
    panelStage = r.stage;
    for (const id of ['node-dialog', 'result-dialog']) {
      $(id).classList.add('hidden');
    }
    if (['node', 'checkpoint', 'result'].includes(r.stage)) {
      game.paused = true;
      $('pause-dialog').classList.add('hidden');
      if (r.stage === 'result') {
        showResult();
      } else {
        showNode();
      }
    }
  }
}
// 在节点选择后推进到下一战斗并恢复画布输入。
function continueRun() {
  if (!session) {
    return;
  }
  const r = session.run;
  if (r.stage === 'checkpoint') {
    session.continue();
  } else {
    session.choose(document.querySelector('input[name=build]:checked').value, 'continue');
  }
  syncSession();
  if (['combat', 'boss'].includes(r.stage)) {
    focusCanvas();
    toast(
      r.stage === 'boss'
        ? '首领：招架 / 反弹三次 → 核心暴露时近战重斩处决；远程重击需两轮命中'
        : '新房间 · 护势、专注与冷却恢复',
      2500,
    );
  }
}
// 下载当前试玩报告，包含远征账本和环境信息。
function exportReport() {
  const report = {
    ...(session ? session.report() : game.report()),
    environment: {
      userAgent: navigator.userAgent,
      gamepad: input.padName || null,
      input: input.device,
    },
    playtest: {
      testers: [],
      note: '自动记录仅供诊断；操作理解、受击归因和路线需由真实试玩者补充。',
    },
  };
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = `forestbound-${session ? 'expedition' : `attempts-${game.attempt}`}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('试玩记录已导出');
}
$('start').onclick = () => startGame();
$('training-start').onclick = () => startGame(true);
$('back-title').onclick = toCamp;
$('training-camp').onclick = toCamp;
$('continue-run').onclick = continueRun;
$('withdraw').onclick = () => {
  session.withdraw();
  syncSession();
};
$('weapon-select').onchange = (e) => {
  previewWeapon = e.target.value;
  if (collectionCount(profile, previewWeapon) > 0) {
    if (selectedWeapon !== previewWeapon) {
      selectedQuality = Object.keys(QUALITIES)
        .reverse()
        .find((q) => ownedQuality(profile, previewWeapon, q));
    }
    selectedWeapon = previewWeapon;
    saveCamp();
  }
  refreshCollection();
};
$('camp-open').onclick = openCamp;
$('camp-close').onclick = closeCamp;
$('character-picker').onclick = (e) => {
  const button = e.target.closest('[data-character]');
  if (!button) {
    return;
  }
  selectedCharacter = button.dataset.character;
  saveCamp();
  renderCamp();
};
// 营地设置按角色保存，出征会复制快照；本趟途中不能改换技能或被动。
$('skill-slot-1').onchange = (e) => {
  profile.characters[selectedCharacter].skill = e.target.value;
  saveCamp();
  renderCamp();
};
$('passive-select').onchange = (e) => {
  profile.characters[selectedCharacter].passive = e.target.value;
  saveCamp();
  renderCamp();
};
$('talent-tree').onclick = (e) => {
  const button = e.target.closest('[data-talent]');
  if (button && learnTalent(profile, selectedCharacter, button.dataset.talent)) {
    saveCamp();
    renderCamp();
  }
};
$('talent-reset').onclick = () => {
  resetTalents(profile, selectedCharacter);
  saveCamp();
  renderCamp();
};
$('camp-weapons').onclick = (e) => {
  const button = e.target.closest('[data-weapon]');
  if (!button || button.disabled) {
    return;
  }
  selectedWeapon = button.dataset.weapon;
  previewWeapon = selectedWeapon;
  selectedQuality = button.dataset.quality;
  saveCamp();
  renderCamp();
};
$('difficulty').onchange = () => {
  $('departure-risk').textContent =
    $('difficulty').value === 'hard'
      ? '高难：每次死亡清空全部未结算奖励，复起时也会丢失。'
      : '普通：复起不扣奖励；最终失败按失败层扣除此前收获。';
};
$('pause-button').onclick = () => {
  if (!$('map-dialog').classList.contains('hidden')) {
    closeMap();
  } else {
    pause(!game.paused);
  }
};
$('resume').onclick = () => pause(false);
for (const id of ['help-button', 'menu-help', 'show-help']) {
  $(id).onclick = showHelp;
}
$('close-help').onclick = closeHelp;
$('retry-button').onclick = () => {
  if (started) {
    retry();
    pause(false);
  }
};
for (const id of ['dungeon-level', 'weapon-level']) {
  $(id).oninput = refreshHint;
}
$('apply').onclick = () => {
  if (session) {
    return;
  }
  const levels = {};
  for (const [id, key] of [
    ['dungeon-level', 'dungeonLevel'],
    ['weapon-level', 'weaponLevel'],
  ]) {
    const n = Number($(id).value);
    if (!Number.isInteger(n) || n < 1 || n > 99) {
      toast('等级请输入 1–99 的整数');
      $(id).focus();
      return;
    }
    levels[key] = n;
  }
  Object.assign(game.options, levels);
  game.options.boon = $('boon').value;
  game.options.training = $('training').value;
  retry();
  pause(false);
};
$('sound').onchange = (e) => (audio.enabled = e.target.checked);
$('shake').onchange = (e) => (renderer.shake = e.target.checked);
// 让调试界面、模拟开关和画面标记保持一致。
function syncDebugControls() {
  game.syncDebug();
  renderer.debug = debugSettings.enabled && debugSettings.showHitboxes;
  for (const [id, key] of debugFields) {
    $(id).checked = debugSettings[key];
    $(id).disabled = key !== 'enabled' && !debugSettings.enabled;
  }
  $('debug-panel').classList.toggle('hidden', !renderer.debug);
  $('debug-mode-badge').classList.toggle('hidden', !debugSettings.enabled);
  const active = [
    ['invincible', '无敌'],
    ['infiniteFocus', '无限专注'],
    ['noCooldowns', '无冷却'],
  ]
    .filter(([key]) => debugSettings[key])
    .map(([, label]) => label);
  $('debug-mode-badge').textContent = `DEBUG · ${active.join(' · ') || '辅助已关闭'}`;
}
for (const [id, key] of debugFields) {
  $(id).onchange = (e) => {
    debugSettings[key] = e.target.checked;
    syncDebugControls();
  };
}
$('export').onclick = exportReport;
$('result-export').onclick = exportReport;
// 消费尚未展示的模拟事件，播放音效与文字提示。
function presentCombatEvents() {
  for (const e of game.events) {
    if (handledEventIds.has(e.id)) {
      continue;
    }
    handledEventIds.add(e.id);
    audio.play(e.type);
    if (e.type === 'shrine') {
      toast('星泉祈愿 · 护势 +1 / 专注 +40 · 本房已使用', 2500);
    }
    if (e.type === 'hurt') {
      toast(`护势破损 · ${e.text}`, 2200);
    }
    if (e.type === 'death' && !session) {
      $('death-source').textContent = e.text;
      toast(`势尽 · ${e.text} · 已自动重开`, 3000);
    }
    if (e.type === 'focus') {
      toast('敌方时间 × 0.4', 1000);
    }
    if (e.type === 'focus-end') {
      toast('敌方时间恢复', 1000);
    }
    if (e.type === 'passive-heal') {
      toast(e.text, 1800);
    }
    if (e.type === 'skill') {
      toast(`${SKILLS[e.text].name} · ${SKILLS[e.text].description}`, 1500);
    }
    if (e.type === 'clear') {
      toast('守卫已击败 · 前往右侧传送门', 2200);
    }
    if (e.type === 'core-open') {
      toast(
        WEAPONS[game.player.weapon].ranged
          ? '核心暴露 · 远程重击命中两轮可击破核心'
          : '三次共鸣 · 核心暴露！用重斩处决',
        2500,
      );
    }
    if (e.type === 'execute') {
      toast('共鸣处决', 2000);
    }
  }
}

// 把当前输入交给远征或训练战斗。
function step(controls) {
  if (session) {
    session.tick(controls);
    syncSession();
  } else {
    game.tick(controls);
  }
}
// 只读绘制游戏，再同步HUD与反馈提示。
function draw() {
  renderer.draw(game, visualFrame);
  updateHud();
  presentCombatEvents();
  if (performance.now() > toastUntil) {
    $('toast').classList.remove('show');
  }
}
// 用手柄方向与确认/返回操作当前面板。
function navigateMenus() {
  const m = input.menu || {};
  const overlay = [...document.querySelectorAll('.overlay')].find(
    (el) => !el.classList.contains('hidden'),
  );
  if (overlay) {
    const els = [
      ...overlay.querySelectorAll(
        'button:not(:disabled),select:not(:disabled),input:not(:disabled)',
      ),
    ].filter((el) => el.getClientRects().length);
    const direction =
      (m.down && !previousMenu.down) || (m.right && !previousMenu.right)
        ? 1
        : (m.up && !previousMenu.up) || (m.left && !previousMenu.left)
          ? -1
          : 0;
    if (direction && els.length) {
      const current = els.indexOf(document.activeElement);
      els[(current + direction + els.length) % els.length].focus();
    }
    if (m.confirm && !previousMenu.confirm) {
      const el = overlay.contains(document.activeElement) ? document.activeElement : els[0];
      if (el instanceof HTMLSelectElement) {
        el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
        el.dispatchEvent(new Event('change'));
      } else {
        el?.click();
      }
    }
    if (m.back && !previousMenu.back) {
      if (overlay.id === 'help-dialog') {
        closeHelp();
      } else if (overlay.id === 'pause-dialog') {
        pause(false);
      } else if (overlay.id === 'camp-dialog') {
        closeCamp();
      } else if (overlay.id === 'map-dialog') {
        closeMap();
      } else if (overlay.id === 'save-dialog' || overlay.id === 'save-confirm-dialog') {
        saveManager.back();
      }
    }
  }
  previousMenu = { ...m };
}
// 处理地图、暂停、指南和重试快捷键。
function handleShortcuts() {
  if (saveManager.isOpen()) {
    if (input.pause) saveManager.back();
    input.pause = false;
    input.help = false;
    input.map = false;
    input.retry = false;
    return;
  }
  if (input.map) {
    input.map = false;
    if (!$('map-dialog').classList.contains('hidden')) {
      closeMap();
    } else {
      openMap();
    }
  }
  if (input.pause) {
    input.pause = false;
    if (
      !$('save-confirm-dialog').classList.contains('hidden') ||
      !$('save-dialog').classList.contains('hidden')
    ) {
      saveManager.back();
    } else if (!$('map-dialog').classList.contains('hidden')) {
      closeMap();
    } else if (!$('camp-dialog').classList.contains('hidden')) {
      closeCamp();
    } else if (started) {
      if (!$('help-dialog').classList.contains('hidden')) {
        closeHelp();
      } else {
        pause(!game.paused);
      }
    }
  }
  if (input.help) {
    input.help = false;
    if (!$('help-dialog').classList.contains('hidden')) {
      closeHelp();
    } else {
      showHelp();
    }
  }
  if (input.retry) {
    input.retry = false;
    if (started && $('map-dialog').classList.contains('hidden')) {
      retry();
      pause(false);
    }
  }
}
const gameLoop = createGameLoop(
  {
    input,
    step,
    draw,
    navigateMenus,
    handleShortcuts,
    get game() {
      return game;
    },
    get started() {
      return started;
    },
    get visualFrame() {
      return visualFrame;
    },
    set visualFrame(value) {
      visualFrame = value;
    },
  },
  testMode,
);
if (testMode) {
  window.__neka = {
    get game() {
      return game;
    },
    get session() {
      return session;
    },
    input,
    renderer,
    advance(n, controls = {}) {
      for (let i = 0; i < n; i++) {
        step(
          i
            ? {
                move: controls.move,
                down: controls.down,
                aim: controls.aim,
                aimTarget: controls.aimTarget,
              }
            : controls,
        );
      }
      draw();
    },
    render(frame = 0) {
      visualFrame = frame;
      draw();
    },
    clock(manual) {
      gameLoop.setManual(manual);
    },
    snapshot() {
      return {
        phase: game.phase,
        attempt: game.attempt,
        player: { ...game.player },
        remaining: game.enemies.filter((e) => e.alive).length,
        log: game.log,
        expedition: session?.run.report(),
      };
    },
  };
}
syncDebugControls();
refreshCollection();
draw();
gameLoop.start();

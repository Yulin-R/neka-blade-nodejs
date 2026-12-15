// 同步护势、专注、F技能消耗/冷却、E禁用提示、地图及首领状态。
import { ENEMY } from '../../enemies/enemies-index.js';
import { WEAPONS } from '../../weapons/weapons-index.js';
import { CHARACTERS, SKILLS } from '../../characters/characters-index.js';
import { collectionCount } from '../../weapons/weapon-collection.js';
import { FLOORS } from '../../world/dungeons/ancient-court/ancient-court-rooms.js';
import { mapGeometry } from '../../world/world-maps.js';
import { amount } from '../ui-format.js';

const names = {
  light1: '轻斩 · 一段',
  light2: '轻斩 · 二段',
  air: '空中斩',
  heavy: '破防重斩',
  dodge: '闪避',
  parry: '招架',
  hurt: '受击硬直',
};
const phaseNames = {
  observe: '观察',
  combat: '交战',
  dead: '势尽',
  clear: '清房',
  complete: '完成',
};

const rangedActionNames = {
  light1: '普通射击',
  light2: '连续射击',
  air: '空中射击',
  heavy: '蓄力射击',
};

// 按原有优先级解析显示名：动作、冲刺、施法、地面移动、腾空。
function actionLabel(player) {
  if (player.action) {
    const kind = player.action.kind;
    if (WEAPONS[player.weapon].ranged) {
      return rangedActionNames[kind] || names[kind];
    }
    if (kind === 'heavy') {
      switch (player.weapon) {
        case 'rapier':
          return '贯穿直刺';
        case 'glaive':
          return '踏步重劈';
        case 'hammer':
          return '碎盾重砸';
        default:
          return names.heavy;
      }
    }
    return names[kind];
  }
  if (player.dash) {
    return '疾风步';
  }
  if (player.castTime) {
    return '施展战技';
  }
  if (!player.grounded) {
    return '腾空';
  }
  return Math.abs(player.vx) > 0.1 ? '移动' : '待机';
}

// context 只提供 game/session/profile/started 的实时读取，以及 $/renderer/input。
export function createHudUI(context) {
  const { $, renderer, input } = context;

  // 刷新当前资源、操作状态和首领进度。
  function updateHud() {
    const p = context.game.player;
    const r = context.session?.run;
    const remaining = context.game.enemies.filter((e) => e.alive).length;
    const floor = r && FLOORS[r.floor - 1];
    $('expedition-strip').classList.toggle('hidden', !r);
    $('world-caption').classList.toggle('hidden', !!context.game.boss);
    $('chapter-number').textContent = r
      ? `${r.floor}-${context.game.boss ? '首领' : r.room}`
      : context.started
        ? '训练'
        : '六层';
    $('chapter-name').textContent = floor?.name || '雾林遗迹';
    $('map-name').textContent = floor?.name || '雾林遗迹';
    $('map-stage').textContent = r ? `${r.floor}-${context.game.boss ? 'B' : r.room}` : '训练';
    $('quest-label').textContent = r
      ? `QUEST · ${r.floor}-${context.game.boss ? 'B' : r.room}`
      : 'QUEST · W0';
    $('world-caption').firstChild.textContent = floor?.name || '青翠边境';
    document.querySelector('.vital-title small').textContent = WEAPONS[p.weapon].name;
    if (r) {
      $('route-label').textContent =
        `${r.floor}层 · ${context.game.boss ? '首领房' : `房间 ${r.room}/3 → 整备`}`;
      $('revives-value').textContent = r.revives;
      $('pending-value').textContent = amount(r.pendingTotal);
      $('settled-value').textContent =
        `共${Object.keys(WEAPONS).reduce((n, w) => n + collectionCount(context.profile, w), 0)}件`;
    }
    $('character-name').textContent = CHARACTERS[p.character].name;
    $('guard-text').textContent = `护势 ${p.guard} / ${p.maxGuard}${p.barrier ? ' · 屏障' : ''}`;
    if ($('guard-slots').children.length !== p.maxGuard) {
      $('guard-slots').innerHTML = Array.from(
        { length: p.maxGuard },
        (_, n) => `<i id="guard-${n + 1}"></i>`,
      ).join('');
    }
    for (let n = 1; n <= p.maxGuard; n++) {
      $(`guard-${n}`).classList.toggle('lost', p.guard < n);
    }
    $('focus-value').textContent = p.focus;
    $('focus-fill').style.width = `${p.focus}%`;
    $('phase').textContent = phaseNames[context.game.phase];
    $('remaining').textContent = String(remaining).padStart(2, '0');
    $('objective').textContent =
      context.game.phase === 'observe'
        ? '沿路标前进，挑战遗迹守卫'
        : context.game.phase === 'combat'
          ? `击败遗迹守卫 ${context.game.enemies.length - remaining} / ${context.game.enemies.length}`
          : context.game.phase === 'dead'
            ? '势尽 · 即将重置房间'
            : context.game.phase === 'complete'
              ? '训练完成 · R 再次挑战'
              : '入口已开启 · 前往右侧推进';
    if (context.game.boss && context.game.phase === 'combat') {
      $('objective').textContent = '读懂预警 · 削血或三共鸣处决';
    }
    if (context.game.options.training !== 'all' && context.game.phase !== 'dead') {
      $('objective').textContent =
        `训练 · ${ENEMY[context.game.options.training].name}（非标准遭遇）`;
    }
    const t = context.game.log.realSeconds ?? context.game.combatFrames / 60;
    $('timer').textContent =
      `${String(Math.floor(t / 60)).padStart(2, '0')}:${(t % 60).toFixed(1).padStart(4, '0')}`;
    $('enemy-dots').innerHTML = context.game.enemies
      .map((e) => `<i class="${e.alive ? '' : 'dead'}"></i>`)
      .join('');
    $('map-player').setAttribute('cx', p.x * 10);
    $('map-player').setAttribute('cy', 180 - (p.y + 0.9) * 10);
    $('map-geometry').setAttribute('d', mapGeometry(context.game));
    $('map-shrine').innerHTML = context.game.shrine
      ? '<path d="M' +
        context.game.shrine.x * 10 +
        ' ' +
        (180 - context.game.shrine.y * 10 - 13) +
        'l5 6-5 6-5-6Z" fill="' +
        (context.game.shrine.used ? '#678d8c' : '#baf5e1') +
        '"/>'
      : '';
    $('map-enemies').innerHTML = context.game.enemies
      .filter((e) => e.alive)
      .map(
        (e) =>
          `<rect x="${e.x * 10 - 2}" y="${180 - (e.y + 0.9) * 10 - 2}" width="4" height="4" fill="#f7c590"/>`,
      )
      .join('');
    $('action-state').textContent = actionLabel(p);
    $('attempt').textContent = r
      ? `${{ base: '基础', swift: '迅步', breaker: '破阵', reflector: '返照' }[r.build]} · 锁定武器`
      : `尝试 ${String(context.game.attempt).padStart(2, '0')}`;
    $('dodge-cd').textContent = p.dodgeCd ? `${(p.dodgeCd / 60).toFixed(1)}s` : '就绪';
    // E槽保持禁用占位，仅显示所选F技能的真实消耗和冷却。
    $('skill1-name').textContent = '已禁用';
    $('focus-cd').textContent = '不可使用';
    $('focus-ability').classList.add('unready');
    const id = context.game.build.skill;
    const s = SKILLS[id];
    const cd = p.skillCds[id] || 0;
    const cost = context.game.skillCost(id);
    $('skill2-name').textContent = s.name;
    $('skill2-cd').textContent = cd
      ? `${(cd / 60).toFixed(1)}s`
      : p.focus < cost
        ? '专注不足'
        : `${cost} 专注`;
    $('second-ability').classList.toggle('unready', cd > 0 || p.focus < cost);
    const ranged = WEAPONS[p.weapon].ranged;
    document.querySelector('.sword-icon').nextElementSibling.innerHTML =
      `${ranged ? '射击' : p.weapon === 'hammer' ? '轻砸' : '轻斩'}<small>左键</small>`;
    document.querySelector('.heavy-icon').nextElementSibling.innerHTML =
      `${ranged ? '蓄力' : p.weapon === 'rapier' ? '直刺' : p.weapon === 'hammer' ? '重砸' : '重斩'}<small>右键</small>`;
    $('focus-border').classList.toggle('active', p.slow > 0);
    $('focus-border').firstElementChild.textContent = '时流减缓 · ENEMY TIME × 0.4';
    $('d-level').textContent = context.game.options.dungeonLevel;
    $('w-level').textContent = context.game.options.weaponLevel;
    $('device').textContent = input.padName ? `${input.device} · 手柄已连接` : '键鼠已就绪';
    $('death-flash').classList.toggle(
      'show',
      context.game.phase === 'dead' && r?.stage !== 'result',
    );
    if (context.game.phase === 'dead') {
      $('death-source').textContent = context.game.log.death?.source || '';
    }
    const cleared = context.game.phase === 'clear' || context.game.phase === 'complete';
    $('clear-card').classList.toggle('show', cleared);
    if (cleared) {
      $('clear-detail').textContent =
        `用时 ${(context.game.log.realClearSeconds ?? context.game.log.clearSeconds ?? 0).toFixed(2)} 秒 · 受击 ${context.game.log.hits.length} 次 · 招架 ${context.game.log.parries.success} 次`;
      $('clear-card').querySelector('h2').textContent =
        context.game.phase === 'complete' && !r ? '关卡完成！' : '遗迹入口已开启';
    }
    $('exit-hint').textContent = r
      ? '走入右侧传送门 · 进入下一房间或整备点'
      : '前往右侧传送门结束本关 · R 再试一次';
    const b = context.game.boss;
    $('boss-hud').classList.toggle('hidden', !b?.alive);
    if (b?.alive) {
      $('boss-name').textContent = b.name;
      $('boss-life').textContent = `${Math.max(0, b.hp)} / ${b.maxHp} · 共鸣 ${b.seals} / 3`;
      $('boss-fill').style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
      $('boss-instruction').textContent =
        b.state === 'exposed'
          ? `核心暴露 ${(b.stun / 60).toFixed(1)}s · ${ranged ? `远程重击命中 ${b.rangedHeavyHitGroups?.size || 0}/2` : '近身重斩处决'}`
          : b.state === 'attack'
            ? `${b.move.name} · ${b.move.kind === 'doom' ? '离开红区，或在落雷时闪避' : b.move.kind === 'sigil' ? '符箭可反弹' : '可招架，或闪避绕背'}`
            : ranged
              ? '远程削血 · 招架或反弹可打断首领'
              : '招架或反弹累积三次共鸣 → 核心暴露时重斩';
    }
    if (renderer.debug) {
      const a = p.action;
      $('debug-panel').textContent =
        `FRAME ${context.game.frame} · ${context.game.phase} | x ${p.x.toFixed(2)} y ${p.y.toFixed(2)} | ${a ? `${a.kind} ${a.t}/${context.game.moves[a.kind].end}` : 'idle'} | 敌时 ×${p.slow ? 0.4 : 1} | ${context.game.options.weapon} · ${context.game.options.boon}`;
    }
  }
  return { updateHud };
}

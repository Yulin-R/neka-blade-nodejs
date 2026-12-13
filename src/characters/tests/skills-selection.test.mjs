import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../combat/combat-controller.js';
import { gamepadInput } from '../../core/core-input.js';
import { CHARACTERS, SKILLS, characterBuild } from '../characters-index.js';
import { defaultProfile, loadProfile } from '../../save/save-profile.js';
const ticks = (g, n, input = {}) => {
  for (let i = 0; i < n; i++) {
    g.tick(i ? {} : input);
  }
};
const game = (character, skill, extra = {}) =>
  new Game({ character, characterConfig: { skill }, ...extra });
test('E和手柄RB均禁用，F独立施放；按住不连发，旧输入缓存不能绕过', () => {
  const g = game('wanderer', 'focus');
  ticks(g, 10, { focus: true });
  assert.equal(g.log.focuses, 0);
  assert.equal(g.player.focus, 50);
  assert.equal(g.castSkill(0), false);
  for (let i = 0; i < 300; i++) {
    g.tick({ skill2: true });
  }
  assert.equal(g.log.focuses, 1);
  assert.equal(g.log.actions.focus, 1);
  const pad = {
    buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
    axes: [0, 0, 0, 0],
  };
  pad.buttons[5].pressed = true;
  assert.equal(gamepadInput(pad).focus, false);
  pad.buttons[7].pressed = true;
  assert.equal(gamepadInput(pad).skill2, true);
});
test('六被动互斥、移速与冷却天赋组合、跨职业配置回退', () => {
  assert.equal(characterBuild('wanderer', { passive: 'drifter' }).speed, 1.1);
  assert.equal(characterBuild('wanderer', { passive: 'drifter' }).parryBonus, 0);
  assert.ok(
    Math.abs(characterBuild('wanderer', { passive: 'drifter', talents: ['stride'] }).speed - 1.21) <
      1e-9,
  );
  assert.equal(characterBuild('warden', { passive: 'ancientHeart' }).maxGuard, 2);
  assert.equal(characterBuild('warden', { passive: 'tenacity' }).maxGuard, 3);
  assert.equal(characterBuild('mystic', { passive: 'spiritHeart' }).costReduction, 10);
  assert.equal(characterBuild('mystic', { passive: 'arcaneLoop' }).costReduction, 0);
  assert.equal(
    characterBuild('mystic', { passive: 'arcaneLoop', talents: ['rhythm'] }).cooldown,
    0.85 * 0.85,
  );
  assert.equal(
    characterBuild('wanderer', { passive: 'tenacity', skill: 'mend' }).passive,
    'roamingHeart',
  );
  assert.equal(characterBuild('wanderer', { skill: 'mend' }).skill, 'focus');
});
function parry(g, id) {
  g.begin('parry');
  g.defend(id, 'parry');
  g.player.action = null;
}
test('游心仅强化成功招架；闪避15点，同一攻击只结算一次', () => {
  const g = new Game();
  g.player.focus = 0;
  parry(g, 'a');
  assert.equal(g.player.focus, 20);
  g.defend('a', 'dodge');
  assert.equal(g.player.focus, 20);
  g.defend('b', 'dodge');
  assert.equal(g.player.focus, 35);
  const h = new Game({ characterConfig: { passive: 'drifter' } });
  h.player.focus = 0;
  parry(h, 'c');
  assert.equal(h.player.focus, 15);
});
test('古木之心只在未满护势时累计，三招架一治疗，每房至多两次，重开清零', () => {
  const g = new Game({ character: 'warden', characterConfig: { passive: 'ancientHeart' } });
  const p = g.player;
  parry(g, 'full');
  assert.equal(p.passiveParries, 0);
  p.guard = 1;
  for (let i = 0; i < 2; i++) {
    parry(g, 'first' + i);
  }
  assert.equal(p.guard, 1);
  parry(g, 'third');
  assert.equal(p.guard, 2);
  assert.equal(p.passiveHeals, 1);
  p.guard = 1;
  for (let i = 0; i < 3; i++) {
    parry(g, 'second' + i);
  }
  assert.equal(p.guard, 2);
  p.guard = 1;
  for (let i = 0; i < 9; i++) {
    parry(g, 'capped' + i);
  }
  assert.equal(p.guard, 1);
  assert.equal(p.passiveHeals, 2);
  g.reset();
  assert.equal(g.player.passiveParries, 0);
  assert.equal(g.player.passiveHeals, 0);
});
test('疾风步五倍速度、总长5、方向锁定且无免伤；遇敌、墙和边界停止', () => {
  const g = game('wanderer', 'windstep', { room: { enemies: [] } });
  g.player.x = 5;
  g.tick({ skill2: true });
  assert.ok(Math.abs(g.player.vx - 35) < 1e-8);
  assert.equal(g.player.protection, 0);
  ticks(g, 20);
  assert.ok(Math.abs(g.player.x - 10) < 1e-8);
  assert.equal(g.player.dash, null);
  assert.equal(g.player.skillCds.windstep, 280);
  for (const passive of ['roamingHeart', 'drifter']) {
    const h = new Game({
      characterConfig: { skill: 'windstep', passive },
      room: { enemies: [['chaser', 8, 1]] },
    });
    h.enemies[0].ai = false;
    h.player.x = 5;
    h.tick({ skill2: true });
    for (let i = 0; i < 15; i++) {
      h.tick({ move: -1 });
    }
    assert.ok(h.player.x <= 7.25 + 1e-8);
    assert.equal(h.player.dash, null);
  }
  const wall = game('wanderer', 'windstep');
  wall.player.x = 13;
  wall.tick({ skill2: true });
  ticks(wall, 12);
  assert.ok(wall.player.x <= wall.wall.left - 0.35 + 1e-8);
  const hit = game('wanderer', 'windstep');
  hit.tick({ skill2: true });
  hit.damage('x', 'hit', 8);
  assert.equal(hit.player.guard, 1);
  assert.equal(hit.player.dash, null);
});
test('风浪不造成伤害，仅打断近战起手；首领只短暂减移动速度', () => {
  const g = game('wanderer', 'windWave', {
    room: {
      enemies: [
        ['chaser', 7, 1],
        ['archer', 8, 1],
        ['lancer', 3, 1],
      ],
    },
  });
  g.player.x = 5;
  for (const e of g.enemies) {
    e.state = 'attack';
    e.t = 5;
    e.attackId = 'a';
  }
  const hp = g.enemies.map((e) => e.hp);
  g.castSkill(1);
  assert.deepEqual(
    g.enemies.map((e) => e.hp),
    hp,
  );
  assert.equal(g.enemies[0].state, 'idle');
  assert.equal(g.enemies[1].state, 'attack');
  assert.ok(g.enemies[0].x > 7);
  assert.ok(g.enemies[2].x < 3);
  const b = game('wanderer', 'windWave', { room: { boss: 3 } });
  b.player.x = 20;
  b.castSkill(1);
  assert.equal(b.enemyMovementRate(b.boss, 1), 0.7);
  assert.equal(b.enemyActionRate(b.boss, 1), 1);
  b.frame += 30;
  assert.equal(b.enemyMovementRate(b.boss, 1), 1);
});
test('风缚范围、扇形、普通/首领移速倍率与到期；攻击和既发弹体不变', () => {
  const g = game('wanderer', 'windBind', {
    room: {
      enemies: [
        ['chaser', 7, 1],
        ['chaser', 3, 1],
        ['chaser', 10, 1],
      ],
    },
  });
  g.player.x = 5;
  g.castSkill(1);
  assert.equal(g.enemyMovementRate(g.enemies[0], 1), 0.4);
  assert.equal(g.enemyMovementRate(g.enemies[1], 1), 1);
  assert.equal(g.enemyMovementRate(g.enemies[2], 1), 1);
  assert.equal(g.enemyActionRate(g.enemies[0], 1), 1);
  g.frame += 90;
  assert.equal(g.enemyMovementRate(g.enemies[0], 1), 1);
  const b = game('wanderer', 'windBind', { room: { boss: 3 } });
  b.player.x = 20;
  b.castSkill(1);
  assert.equal(b.enemyMovementRate(b.boss, 1), 0.7);
});
test('根缚阻止追近和冲撞位移，攻击仍计时；首领免疫，暂停冻结持续时间', () => {
  const g = game('warden', 'rootBind', { room: { enemies: [['boar', 8, 1]] } });
  const e = g.enemies[0];
  g.player.x = 5;
  g.castSkill(1);
  e.state = 'attack';
  e.t = 42;
  const x = e.x;
  g.updateEnemies(1);
  assert.equal(e.x, x);
  assert.equal(e.t, 43);
  const until = e.rootUntil;
  g.paused = true;
  ticks(g, 20);
  assert.equal(g.frame, 0);
  assert.equal(e.rootUntil, until);
  g.paused = false;
  g.frame = until;
  assert.equal(g.enemyMovementRate(e, 1), 1);
  const b = game('warden', 'rootBind', { room: { boss: 3 } });
  b.player.x = 20;
  b.castSkill(1);
  assert.equal(b.boss.rootUntil, undefined);
});
test('星域固定位置、进出边界、三秒到期、普通/首领攻击倍率；既发弹体不减速', () => {
  const g = game('mystic', 'starField', {
    room: {
      enemies: [
        ['chaser', 7, 1],
        ['chaser', 11, 1],
      ],
    },
  });
  g.player.x = 5;
  g.castSkill(1);
  assert.equal(g.enemyActionRate(g.enemies[0], 1), 0.7);
  assert.equal(g.enemyActionRate(g.enemies[1], 1), 1);
  g.player.x = 15;
  assert.equal(g.skillFields[0].x, 5);
  g.projectiles = [{ owner: 'enemy', x: 7, y: 4, vx: 12, vy: 0, life: 100 }];
  g.moveProjectiles(1);
  assert.ok(Math.abs(g.projectiles[0].x - 7.2) < 1e-8);
  g.enemies[0].x = 10;
  assert.equal(g.enemyActionRate(g.enemies[0], 1), 1);
  g.frame = 180;
  assert.equal(g.enemyActionRate(g.enemies[0], 1), 1);
  const b = game('mystic', 'starField', { room: { boss: 3 } });
  b.player.x = 20;
  b.castSkill(1);
  assert.equal(b.enemyActionRate(b.boss, 1), 0.8);
  b.startBossMove('cleave');
  b.updateBoss(1);
  assert.equal(b.boss.t, 0.8);
  b.boss.state = 'exposed';
  b.boss.stun = 180;
  b.updateBoss(1);
  assert.equal(b.boss.stun, 179, '领域不延长核心暴露');
  g.enemies[0].x = 7;
  g.enemies[0].stun = 10;
  g.enemies[0].state = 'stun';
  g.frame = 1;
  g.updateEnemies(1);
  assert.equal(g.enemies[0].stun, 9, '领域不延长普通失衡');
});
test('星芒三弹各自命中、16速度76寿命；风刃正面破盾不扣本体；治疗满时不扣资源', () => {
  const g = game('mystic', 'starburst', { room: { boss: 3 } });
  g.boss.ai = false;
  g.player.x = 22;
  g.castSkill(1);
  assert.equal(g.projectiles.length, 3);
  for (const s of g.projectiles) {
    assert.equal(s.life, 76);
    assert.ok(Math.abs(Math.hypot(s.vx, s.vy) - 16) < 1e-9);
  }
  ticks(g, 20);
  assert.equal(g.boss.hp, 15);
  for (const [character, skill] of [
    ['warden', 'restore'],
    ['mystic', 'mend'],
  ]) {
    const h = game(character, skill);
    h.player.focus = 100;
    assert.equal(h.castSkill(1), false);
    assert.equal(h.player.focus, 100);
    h.player.guard = 1;
    assert.equal(h.castSkill(1), true);
    assert.equal(h.player.guard, 2);
    if (skill === 'mend') {
      assert.equal(h.player.protection, 30);
    }
  }
});
test('旧1/2档迁移、新3档往返、收藏和天赋保留、旧F优先、被动非法回退', () => {
  const old = {
    version: 2,
    collection: { bow: { rare: 200 } },
    characters: {
      wanderer: { points: 8, talents: ['flow'], skills: ['focus', 'bladeWave'] },
      warden: { skills: ['tremor', 'restore'] },
      mystic: { skills: ['starburst', 'frost'] },
    },
  };
  const p = loadProfile(JSON.stringify(old));
  assert.equal(p.version, 3);
  assert.equal(p.collection.bow.rare, 200);
  assert.equal(p.characters.wanderer.points, 8);
  assert.equal(p.characters.wanderer.skill, 'bladeWave');
  assert.equal(p.characters.warden.skill, 'restore');
  assert.equal(p.characters.mystic.skill, 'starField');
  assert.deepEqual(loadProfile(JSON.stringify(p)), p);
  p.characters.warden.passive = 'drifter';
  assert.equal(loadProfile(JSON.stringify(p)).characters.warden.passive, 'tenacity');
  assert.equal(
    loadProfile(JSON.stringify({ version: 1, glaivePoints: 1150 })).collection.glaive.common,
    1150,
  );
});

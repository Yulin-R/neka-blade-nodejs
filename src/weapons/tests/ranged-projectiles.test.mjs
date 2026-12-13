import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../combat/combat-controller.js';
import { WEAPONS, shotGuide } from '../weapons-index.js';

const settings = {
  bow: { light: [16, 48], heavy: [22, 54] },
  staff: { light: [13, 54], heavy: [10, 60] },
};
function fixture(weapon) {
  const g = new Game({ weapon, room: { enemies: [] }, autoRetry: false });
  // Isolate expiry from walls, enemies and the edge of the room.
  g.wall = { left: 100, right: 101, bottom: 1, top: 3 };
  return g;
}
function release(g, kind) {
  g.begin(kind);
  g.player.action.t = g.moves[kind].start - 1;
  g.tick();
  return [...g.projectiles];
}
const near = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('弓和法杖的两段轻击、空射和重击使用各自弹速与寿命，散射三弹一致', () => {
  for (const [weapon, config] of Object.entries(settings)) {
    for (const kind of ['light1', 'light2', 'air', 'heavy']) {
      const g = fixture(weapon);
      const [speed, life] = config[kind === 'heavy' ? 'heavy' : 'light'];
      g.player.y = 5;
      const shots = release(g, kind);
      const origins = shots.map((s) => ({ x: s.px, y: s.py }));
      assert.equal(shots.length, weapon === 'staff' && kind === 'heavy' ? 3 : 1);
      for (const shot of shots) {
        near(Math.hypot(shot.vx, shot.vy), speed);
        assert.equal(shot.life, life - 1);
        assert.equal(shot.source, weapon);
      }
      for (let age = 2; age < life; age++) {
        g.tick();
        assert.equal(g.projectiles.length, shots.length);
        assert.ok(g.projectiles.every((s) => s.life === life - age));
      }
      g.tick();
      assert.equal(g.projectiles.length, 0);
      for (const [i, shot] of shots.entries()) {
        assert.equal(shot.life, 0);
        near(Math.hypot(shot.x - origins[i].x, shot.y - origins[i].y), (speed * life) / 60);
      }
      assert.equal(g.events.filter((e) => e.type === 'shot').length, 1);
    }
  }
});

test('弹体暂停和命中停顿时冻结，凝神减速不延长玩家弹体寿命', () => {
  for (const weapon of Object.keys(settings)) {
    const g = fixture(weapon);
    const [shot] = release(g, 'light1');
    const before = JSON.stringify(shot);
    g.paused = true;
    for (let i = 0; i < 5; i++) {
      g.tick();
    }
    assert.equal(JSON.stringify(shot), before);
    g.paused = false;
    g.hitstop = 2;
    g.tick();
    g.tick();
    assert.equal(JSON.stringify(shot), before);
    g.player.slow = 90;
    g.tick();
    assert.equal(shot.life, settings[weapon].light[1] - 2);
    near(shot.x - shot.px, settings[weapon].light[0] / 60);
  }
});

test('新寿命限制实际射程，范围内可命中、超过弹体寿命的目标不受伤', () => {
  for (const [weapon, config] of Object.entries(settings)) {
    for (const kind of ['light1', 'heavy']) {
      const [speed, life] = config[kind === 'heavy' ? 'heavy' : 'light'];
      const distance = (speed * life) / 60;
      for (const [offset, hit] of [
        [-0.7, true],
        [0.7, false],
      ]) {
        const g = fixture(weapon);
        release(g, kind);
        const enemy = {
          ...new Game({ room: { enemies: [['chaser', 2.45 + distance + offset, 1]] } }).enemies[0],
          ai: false,
          hp: 10,
          maxHp: 10,
        };
        g.enemies = [enemy];
        g.phase = 'combat';
        for (let i = 0; i < life + 4; i++) {
          g.tick();
        }
        assert.equal(enemy.hp < 10, hit, `${weapon} ${kind} offset ${offset}`);
      }
    }
  }
});

test('武器寿命配置不影响角色技能弹体或招架反弹弹体', () => {
  const skill = new Game({ weapon: 'staff', character: 'mystic' });
  skill.player.focus = 100;
  assert.equal(skill.castSkill(1), true);
  assert.equal(skill.projectiles.length, 3);
  for (const shot of skill.projectiles) {
    assert.equal(shot.life, 76);
    near(Math.hypot(shot.vx, shot.vy), 16);
  }
  const reflected = fixture('bow');
  reflected.begin('parry');
  reflected.player.action.t = 1;
  reflected.projectiles.push({
    id: 'enemy-arrow',
    owner: 'enemy',
    x: 3,
    y: 1.9,
    px: 3.2,
    py: 1.9,
    vx: -12,
    vy: 0,
    life: 180,
    wall: null,
  });
  reflected.resolveParry();
  assert.equal(reflected.projectiles[0].owner, 'player');
  assert.equal(reflected.projectiles[0].life, 150);
});

test('辅助线终点与实际弹体寿命结束位置一致，支持轻击、空射、蓄力散射和左右瞄准', () => {
  for (const weapon of ['bow', 'staff']) {
    for (const kind of ['light1', 'light2', 'air', 'heavy']) {
      for (const dir of [1, -1]) {
        const g = fixture(weapon);
        Object.assign(g.player, { x: dir === 1 ? 2 : 30, y: 5, dir, aim: 0.3 });
        g.begin(kind);
        const before = JSON.stringify(g);
        const guide = shotGuide(g.player);
        assert.equal(JSON.stringify(g), before);
        g.player.action.t = g.moves[kind].start - 1;
        g.tick({ aim: 0.3 });
        const shots = [...g.projectiles];
        assert.equal(guide.rays.length, shots.length);
        for (let i = 1; i < g.moves[kind].life; i++) {
          g.tick();
        }
        for (const [i, shot] of shots.entries()) {
          near(shot.x, guide.rays[i].endX);
          near(shot.y, guide.rays[i].endY);
          assert.equal(shot.life, 0);
        }
      }
    }
  }
});

test('修改弹速、寿命或散射配置后辅助线立即更新，近战不显示辅助线', () => {
  const g = fixture('staff');
  const move = WEAPONS.staff.moves.heavy;
  const before = { speed: move.speed, life: move.life, fan: move.fan };
  g.begin('heavy');
  try {
    move.speed = 12;
    move.life = 45;
    move.fan = false;
    const guide = shotGuide(g.player);
    near(guide.distance, 9);
    assert.equal(guide.rays.length, 1);
    move.life = 75;
    near(shotGuide(g.player).distance, 15);
  } finally {
    Object.assign(move, before);
  }
  g.player.action = null;
  assert.equal(shotGuide(g.player).kind, 'light1');
  g.player.grounded = false;
  assert.equal(shotGuide(g.player).kind, 'air');
  for (const weapon of ['blade', 'glaive', 'rapier', 'hammer']) {
    assert.equal(shotGuide({ ...g.player, weapon }), null);
  }
});

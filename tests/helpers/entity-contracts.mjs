import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../src/combat/combat-controller.js';
import { NORMAL_ENEMIES, bossFor } from '../../src/enemies/enemies-index.js';
import { SKILLS, characterBuild } from '../../src/characters/characters-index.js';
export function testEnemy(id, expected) {
  test(`${id}: 独立攻击有效期、弹体及恢复`, () => {
    const g = new Game({ room: { enemies: [[id, 7, 1]] } }),
      e = g.enemies[0],
      cfg = NORMAL_ENEMIES[id].data;
    for (const k of ['start', 'active', 'end']) assert.equal(cfg[k], expected[k]);
    g.player.x = 5;
    e.state = 'attack';
    e.attackId = 'test';
    e.aim = { x: 5, y: 1.9 };
    if (expected.shots) {
      e.t = expected.start - 1;
      g.updateEnemies(1);
      assert.equal(g.projectiles.length, expected.shots);
      for (const s of g.projectiles)
        assert.ok(Math.abs(Math.hypot(s.vx, s.vy) - expected.speed) < 1e-9);
      g.updateEnemies(1);
      assert.equal(g.projectiles.length, expected.shots, '同一发射帧仅生成一轮');
    } else {
      e.t = expected.start - 1;
      assert.equal(g.enemyActive(e), false);
      g.updateEnemies(1);
      assert.equal(g.enemyActive(e), true);
      e.t = expected.start + expected.active;
      assert.equal(g.enemyActive(e), false);
    }
    e.t = expected.end - 1;
    g.updateEnemies(1);
    assert.equal(e.state, 'idle');
    assert.equal(e.t, 0);
    e.stun = 2;
    e.state = 'stun';
    g.updateEnemies(1);
    assert.equal(e.state, 'stun');
    g.updateEnemies(1);
    assert.equal(e.state, 'idle');
    if (id === 'shield') {
      e.t = 41;
      e.state = 'attack';
      assert.equal(g.shielded(e), true);
      e.t = 42;
      assert.equal(g.shielded(e), false);
    }
  });
}
export function testCharacter(id, expected) {
  test(`${id}: 护势、技能消耗、效果与冷却`, () => {
    assert.equal(characterBuild(id).maxGuard, expected.guard);
    for (const s of expected.skills) {
      const g = new Game({ character: id, characterConfig: { skill: s.id } }),
        p = g.player;
      p.focus = 100;
      p.guard--;
      const before = p.guard,
        cost = s.cost - g.build.costReduction;
      assert.equal(g.skillCost(s.id), cost);
      assert.equal(g.castSkill(1), true);
      assert.equal(p.focus, 100 - cost);
      assert.equal(p.skillCds[s.id], s.cooldown);
      assert.equal(g.castSkill(1), false, '冷却内不能重复施放');
      if (SKILLS[s.id].kind === 'heal') assert.equal(p.guard, before + 1);
      if (SKILLS[s.id].kind === 'barrier') assert.equal(p.barrier, SKILLS[s.id].duration);
      if (SKILLS[s.id].kind === 'slow') assert.equal(p.slow, SKILLS[s.id].duration);
      g.reset();
      assert.equal(g.player.guard, g.player.maxGuard);
      assert.deepEqual(g.player.skillCds, {});
    }
  });
}
export function testWeapon(id, expected) {
  test(`${id}: 各攻击起手、单目标伤害和动作结束`, () => {
    for (const [kind, x] of Object.entries(expected)) {
      const g = new Game({ weapon: id, quality: 'common', room: { boss: 3 } });
      g.boss.ai = false;
      g.player.x = g.boss.x - 1.5;
      g.player.dir = 1;
      assert.equal(g.moves[kind].start, x.start);
      assert.equal(g.moves[kind].end, x.end);
      g.begin(kind);
      for (let i = 1; i < x.start; i++) g.tick({});
      assert.equal(g.boss.hp, g.boss.maxHp, '起手前不伤害首领');
      for (let i = 0; i < x.end + 30; i++) g.tick({});
      assert.equal(g.boss.hp, g.boss.maxHp - x.power, `${kind}每轮对单一目标伤害`);
      assert.equal(g.player.action, null);
    }
  });
}
export function testBoss(floor, expected) {
  test(`首领${floor}: 独立技能循环、锁定发射及核心恢复`, () => {
    const g = new Game({ room: { boss: floor } }),
      b = g.boss;
    assert.equal(b.maxHp, expected.hp);
    for (let i = 1; i < expected.idle; i++) g.updateBoss(1);
    assert.equal(b.state, 'idle');
    g.updateBoss(1);
    assert.equal(b.state, 'attack');
    assert.ok(expected.skills.includes(b.move.kind));
    for (const kind of expected.skills) {
      g.startBossMove(kind);
      const m = b.move;
      assert.equal(m, bossFor(b).attacks[kind]);
      b.t = m.start - 1;
      b.aim = { x: g.player.x, y: g.player.y + 0.9 };
      const shots = g.projectiles.length;
      g.updateBoss(1);
      if (kind === 'sigil') assert.equal(g.projectiles.length, shots + 1);
      else if (kind !== 'doom') assert.equal(g.enemyActive(b), true);
      b.t = m.end - 1;
      g.updateBoss(1);
      assert.equal(b.state, 'idle');
    }
    g.resonate(b);
    g.resonate(b);
    g.resonate(b);
    assert.equal(b.state, 'exposed');
    assert.equal(b.stun, 180);
    g.updateBoss(180);
    assert.equal(b.state, 'idle');
    assert.equal(b.seals, 0);
  });
}

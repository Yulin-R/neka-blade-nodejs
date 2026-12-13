import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../../combat/combat-controller.js';
import { shotSpreads } from '../weapons-index.js';

// 独立验收值：轻击/空击和重击分别对应四档品质，包含1.5伤害的小数取整。
const expected = {
  blade: [
    [1, 1.15, 1.35, 1.6],
    [2, 2.3, 2.7, 3.2],
  ],
  glaive: [
    [1.5, 1.73, 2.03, 2.4],
    [3, 3.45, 4.05, 4.8],
  ],
  rapier: [
    [1, 1.15, 1.35, 1.6],
    [1.8, 2.07, 2.43, 2.88],
  ],
  hammer: [
    [2, 2.3, 2.7, 3.2],
    [4, 4.6, 5.4, 6.4],
  ],
  bow: [
    [1.5, 1.73, 2.03, 2.4],
    [3, 3.45, 4.05, 4.8],
  ],
  staff: [
    [1, 1.15, 1.35, 1.6],
    [2, 2.3, 2.7, 3.2],
  ],
};

test('六武器四档品质、四种攻击对普通敌人与两首领真实扣血一致，重复检测不叠伤', () => {
  for (const [weapon, values] of Object.entries(expected)) {
    for (const [index, quality] of ['common', 'fine', 'rare', 'epic'].entries()) {
      for (const kind of ['light1', 'light2', 'air', 'heavy']) {
        for (const target of ['normal', 3, 6]) {
          const room = target === 'normal' ? { enemies: [['chaser', 11, 1]] } : { boss: target };
          const g = new Game({ weapon, quality, room, autoRetry: false });
          const e = g.enemies[0];
          Object.assign(e, { x: 11, y: 1, hp: 100, maxHp: 100, ai: false });
          Object.assign(g.player, { x: 10, y: 1, dir: 1 });
          g.wall = { left: 100, right: 101, bottom: 1, top: 4 };
          g.begin(kind);
          const move = g.moves[kind];
          g.player.action.t = move.start;
          if (move.projectile) {
            g.fire(
              move.power,
              kind === 'heavy' ? 'heavy' : 'ranged',
              shotSpreads(move),
              move.speed,
              move.pierce || 0,
              weapon,
              move.life,
            );
            g.moveProjectiles(1);
          }
          g.resolvePlayerAttack();
          const damage = values[kind === 'heavy' ? 1 : 0][index];
          assert.equal(
            e.hp,
            Number((100 - damage).toFixed(2)),
            `${weapon}/${quality}/${kind}/${target}`,
          );
          g.resolvePlayerAttack();
          assert.equal(e.hp, Number((100 - damage).toFixed(2)), '重复有效帧不叠伤；法杖三弹不叠伤');
        }
      }
    }
  }
});

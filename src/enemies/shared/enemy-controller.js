// 普通敌人的感知、失衡、攻击推进和公平排队；同一时刻限制近战/远程攻击名额。
import { ENEMY, NORMAL_ENEMIES, isRanged } from '../enemies-index.js';
export const methods = {
  // 检查远程起手或敌方弹体是否仍占用远程名额。
  rangedBusy() {
    return (
      this.enemies.some(
        (e) => e.alive && isRanged(e) && e.state === 'attack' && e.t < ENEMY[e.kind].start,
      ) || this.projectiles.some((p) => p.owner === 'enemy')
    );
  },
  // 检查近战起手/有效段是否仍占用近战名额。
  meleeBusy() {
    return this.enemies.some(
      (e) =>
        e.alive &&
        !isRanged(e) &&
        e.state === 'attack' &&
        e.t < ENEMY[e.kind].start + ENEMY[e.kind].active,
    );
  },
  // 推进普通敌人，再为等待时间最长的候选分配攻击名额。
  updateEnemies(rate) {
    if (this.boss) {
      this.updateBoss(rate);
      return;
    }
    const p = this.player;
    const candidates = [];
    for (const e of this.enemies) {
      if (!e.alive || !e.ai) {
        continue;
      }
      const cfg = ENEMY[e.kind];
      const actionRate = this.enemyActionRate(e, rate);
      // 星域只改变移动和攻击；既有失衡恢复仍按全局敌方时间推进。
      if (e.stun > 0) {
        e.stun = Math.max(0, e.stun - rate);
        e.state = e.stun ? 'stun' : 'idle';
        continue;
      }
      if (e.state === 'attack') {
        const previous = e.t;
        e.t += actionRate;
        NORMAL_ENEMIES[e.kind].ai.updateAttack(this, e, p, cfg, actionRate, previous);
        if (e.t >= cfg.end) {
          e.state = 'idle';
          e.t = 0;
          e.wait = 0;
        }
        continue;
      }
      if (NORMAL_ENEMIES[e.kind].ai.consider(this, e, p, cfg, actionRate)) {
        candidates.push(e);
      }
    }
    for (const e of candidates) {
      e.wait += this.enemyActionRate(e, rate);
    }
    candidates.sort((a, b) => b.wait - a.wait || a.index - b.index);
    for (const e of candidates) {
      if (isRanged(e) ? this.rangedBusy() : this.meleeBusy()) {
        continue;
      }
      e.state = 'attack';
      e.t = 0;
      e.attackId = this.id();
      e.aim = { x: p.x, y: p.y + 0.9 };
      this.emit('warning', e.x, e.y + 2, e.kind);
    }
  },
};

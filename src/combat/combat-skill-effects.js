// F键主动技能的消耗、冷却和效果派发；各职业参数保存在其skills文件。
import { wallMove } from '../core/core-collision.js';
import { SKILLS } from '../characters/characters-index.js';
import { ENEMY, isRanged } from '../enemies/enemies-index.js';
// F键仅有一个主动技能；E键的0号槽在所有入口均不可施放。
export const methods = {
  // 在基础专注消耗上应用当前被动与天赋减免。
  skillCost(id = this.build.skill) {
    return Math.max(0, (SKILLS[id]?.cost || 0) - this.build.costReduction);
  },
  // 校验F技能的资源和冷却，执行唯一主动效果。
  castSkill(slot = 1) {
    if (slot !== 1) {
      return false;
    }
    const p = this.player;
    const id = this.build.skill;
    const s = SKILLS[id];
    const cost = this.skillCost(id);
    if (!s || p.dash || p.focus < cost || (p.skillCds[id] || 0) > 0) {
      return false;
    }
    // 满护势拒绝治疗，不扣资源或进入冷却。
    if (s.kind === 'heal' && p.guard >= p.maxGuard) {
      return false;
    }
    if (!this.debugEnabled('infiniteFocus')) {
      p.focus -= cost;
    }
    p.skillCds[id] = this.debugEnabled('noCooldowns')
      ? 0
      : Math.round(s.cooldown * this.build.cooldown);
    p.focusCd = p.skillCds[id]; // 原导出冷却字段现表示唯一F技能。
    if (s.kind === 'slow') {
      p.slow = s.duration;
      this.log.focuses++;
      this.emit('focus');
    }
    if (s.kind === 'dash') {
      p.dash = {
        dir: p.dir,
        remaining: s.distance,
        speed: 7 * this.build.speed * s.speedMultiplier,
      };
    }
    if (s.kind === 'barrier') {
      p.barrier = s.duration;
    }
    if (s.kind === 'heal') {
      p.guard = Math.min(p.maxGuard, p.guard + 1);
      p.protection = Math.max(p.protection, s.protection || 0);
    }
    // 每颗星芒独立命中；风刃携带破盾标记，依然属于技能而非武器重击。
    if (s.kind === 'bolt' || s.kind === 'fan') {
      this.fire(
        s.power + this.build.skillPower,
        'skill',
        s.spreads || [0],
        s.speed,
        0,
        id,
        s.life,
        { breakShield: !!s.breakShield },
      );
    }
    if (s.kind === 'push') {
      for (const e of this.enemies) {
        if (this.skillTargetInRange(e, s.radius)) {
          if (e.kind === 'boss') {
            this.applyMovementSlow(e, s.bossMoveRate, s.bossDuration);
          } else {
            const direction = Math.sign(e.x - p.x) || p.dir;
            wallMove(
              e,
              e.x + direction * s.pushDistance,
              e.kind === 'boar' ? 0.75 : 0.4,
              this.wall,
            );
            // 只打断普通近战起手，不取消远程射击或已经生效的近战。
            if (!isRanged(e) && e.state === 'attack' && e.t < ENEMY[e.kind].start) {
              e.state = 'idle';
              e.t = 0;
              e.wait = 0;
            }
          }
        }
      }
    }
    if (s.kind === 'moveSlow') {
      for (const e of this.enemies) {
        if (this.skillTargetInRange(e, s.radius, s.halfAngle)) {
          this.applyMovementSlow(e, e.kind === 'boss' ? s.bossMoveRate : s.moveRate, s.duration);
        }
      }
    }
    if (s.kind === 'root') {
      for (const e of this.enemies) {
        if (e.kind !== 'boss' && this.skillTargetInRange(e, s.radius)) {
          e.rootUntil = this.frame + s.duration;
        }
      }
    }
    if (s.kind === 'field') {
      this.skillFields.push({
        x: p.x,
        y: p.y,
        radius: s.radius,
        expiresAt: this.frame + s.duration,
        actionRate: s.actionRate,
        bossActionRate: s.bossActionRate,
      });
    }
    p.castTime = 16;
    this.log.actions[id] = (this.log.actions[id] || 0) + 1;
    this.emit('skill', p.x, p.y + 1, id);
    return true;
  },
};

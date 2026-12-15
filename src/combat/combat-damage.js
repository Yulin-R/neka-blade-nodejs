// 玩家与敌人的有效命中、盾牌、伤害、处决、护势和死亡结算。
import {
  overlap,
  hurtbox,
  segmentBox,
  attackBox,
  meleeAttackEnvelope,
  meleeShapeOverlap,
  wallMove,
} from '../core/core-collision.js';
import { damageForQuality } from '../weapons/shared/weapon-damage.js';
import { combatRulesFor } from '../weapons/weapon-registry.js';
import { ENEMY, isRanged } from '../enemies/enemies-index.js';

function nearestDistance(player, enemy) {
  const box = hurtbox(enemy);
  const dx = Math.max(box.left - player.x, 0, player.x - box.right);
  const py = player.y + 0.9;
  const dy = Math.max(box.bottom - py, 0, py - box.top);
  return Math.hypot(dx, dy);
}

function attackTieRank(actionId, enemyId) {
  // 每次动作都会得到不同、可复现的随机顺序，避免同帧并列目标总偏向数组首项。
  let hash = 2166136261;
  for (const char of `${actionId}:${enemyId}`) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  }
  return hash >>> 0;
}

function nearestFirst(targets, player, action) {
  const ranked = targets
    .map((enemy) => ({ enemy, distance: nearestDistance(player, enemy) }))
    .sort((a, b) => a.distance - b.distance);
  const result = [];
  for (let start = 0; start < ranked.length; ) {
    let end = start + 1;
    while (end < ranked.length && ranked[end].distance - ranked[start].distance <= 0.01) {
      end++;
    }
    result.push(
      ...ranked
        .slice(start, end)
        .sort((a, b) => attackTieRank(action.id, a.enemy.id) - attackTieRank(action.id, b.enemy.id))
        .map((entry) => entry.enemy),
    );
    start = end;
  }
  return result;
}

export const methods = {
  // 查询普通怪或首领近战是否正处有效区间。
  enemyActive(e) {
    const cfg = e.kind === 'boss' ? e.move : ENEMY[e.kind];
    return (
      !!cfg &&
      e.alive &&
      !isRanged(e) &&
      !['sigil', 'doom'].includes(e.move?.kind) &&
      e.state === 'attack' &&
      e.t >= cfg.start &&
      e.t < cfg.start + cfg.active
    );
  },
  // 盾卫失衡或攻击后段不举盾，其余时间正面格挡。
  shielded(e) {
    return e.kind === 'shield' && e.stun <= 0 && !(e.state === 'attack' && e.t >= 42);
  },
  // 设置失衡时长并打断当前普通敌人动作。
  stagger(e, frames) {
    e.stun = frames;
    e.stunMax = frames;
    e.state = 'stun';
    e.t = 0;
  },
  // 结算格挡、破盾、品质倍率、特殊击杀及首领核心处决。
  hitEnemy(e, sourceX, kind, id, power, attack = null) {
    if (!e.alive) {
      return false;
    }
    e.impact = {
      frame: this.frame,
      dir: e.x >= sourceX ? 1 : -1,
      kind: 'hit',
      heavy: kind === 'heavy',
    };
    if (this.shielded(e) && (sourceX - e.x) * e.dir >= 0) {
      const breaks = kind === 'heavy' || attack?.breakShield;
      e.impact.kind = breaks ? 'break' : 'block';
      if (breaks) {
        if (!isRanged(e)) {
          e.alerted = true;
        }
        const weaponStun = combatRulesFor(this.options.weapon).shieldBreakStun;
        const boonStun = this.options.boon === 'breaker' ? 18 : 0;
        this.stagger(e, weaponStun + boonStun);
        this.emit('break', e.x, e.y + 1.3);
      } else {
        this.emit('block', e.x, e.y + 1.2);
      }
      if (!attack?.executeShield) {
        return false;
      }
    }
    if (e.kind !== 'boss' && !isRanged(e)) {
      e.alerted = true;
    }
    if (e.kind === 'boss' && kind === 'reflect') {
      this.resonate(e);
    }
    const remoteCoreHit =
      e.kind === 'boss' &&
      e.state === 'exposed' &&
      kind === 'heavy' &&
      ['bow', 'staff'].includes(attack?.projectileSource);
    if (remoteCoreHit) {
      e.rangedHeavyHitGroups ??= new Set();
      e.rangedHeavyHitGroups.add(attack.projectileVolleyId || id);
    }
    if (e.kind === 'boss' && e.state === 'exposed' && kind === 'heavy' && power === undefined) {
      e.hp = 0;
      this.emit('execute', e.x, e.y + 2);
    } else if (remoteCoreHit && e.rangedHeavyHitGroups.size >= 2) {
      e.hp = 0;
      this.emit('execute', e.x, e.y + 2);
    } else if (e.kind === 'shield' && attack?.executeShield) {
      e.hp = 0;
    } else {
      // 武器普通伤害直接读取当前招式，不再为普通敌人与首领分开设值。
      // 显式power用于技能、远程弹体和反弹，避免继承近战武器伤害。
      const base = power ?? attack?.power ?? this.moves[kind]?.power ?? 1;
      const damage = damageForQuality(base, kind === 'reflect' ? 'common' : this.options.quality);
      e.hp = Math.round((e.hp - damage) * 100) / 100;
    }
    e.flashUntil = this.frame + 6;
    this.hitstop = 2;
    this.emit('hit', e.x, e.y + 1);
    if (e.hp <= 0) {
      e.alive = false;
      e.state = 'dead';
      this.gain(10);
      this.log.kills.push({
        enemy: e.id,
        kind: e.kind,
        frame: this.frame,
        attack: id,
        method: kind,
      });
      this.emit('kill', e.x, e.y + 1);
    } else if (e.kind !== 'boss') {
      this.stagger(e, ENEMY[e.kind].stun);
    }
    return true;
  },
  // 处理近战范围和友方弹体命中，确保一次动作不重复伤害。
  resolvePlayerAttack() {
    const p = this.player;
    const a = p.action;
    const m = a && this.moves[a.kind];
    if (m?.range && this.active(a)) {
      const previous = a.previousPosition?.t === a.t ? a.previousPosition : p;
      const sweptEnvelope = meleeAttackEnvelope(p, m, a, previous);
      const targets = nearestFirst(
        this.enemies.filter(
          (e) =>
            e.alive &&
            !a.hits.has(e.id) &&
            overlap(sweptEnvelope, hurtbox(e)) &&
            meleeShapeOverlap(p, m, a, hurtbox(e), previous) &&
            segmentBox(p.x, p.y + 0.9, e.x, e.y + 0.9, this.wall) === null,
        ),
        p,
        a,
      );
      for (const e of targets) {
        if (a.hits.size >= (m.maxTargets ?? (a.kind === 'heavy' ? 2 : 1))) {
          break;
        }
        // A shield consumes a target slot too; the cap lasts for the entire action.
        // Move traits travel only with an actual weapon strike, never a skill or reflection.
        a.hits.add(e.id);
        this.hitEnemy(e, p.x, a.kind, a.id, undefined, m);
      }
    }
    for (const shot of this.projectiles) {
      if (shot.owner === 'player' && !shot.remove) {
        const candidates = this.enemies
          .filter((e) => e.alive && !shot.hitIds?.has(e.id))
          .map((e) => ({ e, t: segmentBox(shot.px, shot.py, shot.x, shot.y, hurtbox(e), 0.1) }))
          .filter((c) => c.t !== null)
          .sort((a, b) => a.t - b.t);
        for (const target of candidates) {
          if (shot.wall === null || target.t < shot.wall) {
            const kind = shot.kind || 'reflect';
            if (
              this.hitEnemy(target.e, shot.px, kind, shot.id, shot.power, {
                ...shot.traits,
                projectileSource: shot.source,
                projectileVolleyId: shot.volleyId,
              }) &&
              kind === 'reflect' &&
              this.options.boon === 'reflector'
            ) {
              this.gain(15);
            }
            shot.hitIds?.add(target.e.id);
            if (!shot.pierce) {
              shot.remove = true;
              break;
            }
            shot.pierce--;
          }
        }
      }
    }
    this.projectiles = this.projectiles.filter(
      (a) => !a.remove && (a.owner === 'enemy' || (a.wall === null && !a.outside)),
    );
  },
  // 处理闪避、保护、屏障、护势损失和死亡。
  damage(id, source, x, lethal = false) {
    const p = this.player;
    if (p.action?.kind === 'dodge' && p.action.t <= 9) {
      this.defend(id, 'dodge');
      return;
    }
    if (this.debugEnabled('invincible')) {
      return;
    }
    if (p.protection > 0 && !lethal) {
      return;
    }
    if (p.barrier > 0 && !lethal) {
      p.barrier = 0;
      this.emit('block', p.x, p.y + 1);
      return;
    }
    p.dash = null;
    p.impact = { frame: this.frame, dir: p.x >= x ? 1 : -1, kind: 'hit', heavy: false };
    p.flashUntil = this.frame + 6;
    p.guard = lethal ? 0 : p.guard - 1;
    p.protection = 45;
    this.log.hits.push({ frame: this.frame, source, attack: id, x });
    this.emit('hurt', p.x, p.y + 1, source);
    wallMove(p, p.x + (p.x < x ? -0.6 : 0.6), 0.35, this.wall);
    p.vx = 0;
    if (p.guard <= 0) {
      this.phase = 'dead';
      this.deadDelay = 9;
      this.buffer.clear();
      this.log.death = { source, attack: id, frame: this.frame };
      this.emit('death', p.x, p.y + 1, source);
    } else {
      this.begin('hurt');
    }
  },
  // 结算敌方近战、落雷和弹体对玩家的命中。
  resolveEnemyHits() {
    const p = this.player;
    for (const e of this.enemies) {
      if (
        this.enemyActive(e) &&
        !this.defended.has(e.attackId) &&
        overlap(
          attackBox(e, e.kind === 'boss' ? e.move.range : ENEMY[e.kind].range),
          hurtbox(p, 0.35),
        ) &&
        segmentBox(e.x, e.y + 0.9, p.x, p.y + 0.9, this.wall) === null
      ) {
        this.damage(
          e.attackId,
          e.kind === 'boss' ? `${e.name} · ${e.move.name}` : `${ENEMY[e.kind].name} ${e.index + 1}`,
          e.x,
        );
      }
    }
    const b = this.boss;
    if (
      b?.alive &&
      b.state === 'attack' &&
      b.move.kind === 'doom' &&
      b.t >= b.move.start &&
      b.t < b.move.start + b.move.active &&
      !this.defended.has(b.attackId)
    ) {
      if (b.zones.some((x) => Math.abs(p.x - x) < 1.55) && p.y < 9) {
        this.damage(b.attackId, `${b.name} · 致命落雷`, b.x, true);
      }
    }
    for (const a of this.projectiles) {
      if (a.owner === 'enemy' && !a.remove) {
        if (this.defended.has(a.id)) {
          a.remove = true;
          continue;
        }
        const t = segmentBox(a.px, a.py, a.x, a.y, hurtbox(p, 0.35), 0.1);
        if (t !== null && (a.wall === null || t < a.wall)) {
          const shooter = this.enemies.find((e) => e.id === a.source);
          this.damage(
            a.id,
            this.boss
              ? this.boss.name + ' · 共鸣符箭'
              : (ENEMY[shooter?.kind]?.name || '弩手') +
                  ' ' +
                  ((shooter?.index ?? 0) + 1) +
                  ' · ' +
                  (a.visual === 'spore' ? '孢子弹' : '弩箭'),
            a.px,
          );
          a.remove = true;
        }
      }
    }
    this.projectiles = this.projectiles.filter((a) => !a.remove && a.wall === null && !a.outside);
  },
};

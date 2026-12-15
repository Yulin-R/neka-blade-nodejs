// 房内战斗状态与60Hz更新顺序；先模拟动作，再移动、招架、命中与清房。
import { methods as passiveMethods } from '../characters/shared/character-passive-effects.js';
import { methods as controlMethods } from './combat-controls.js';
import { movesFor, WEAPONS, shotSpreads } from '../weapons/weapons-index.js';
import { characterBuild } from '../characters/characters-index.js';
import { MAPS } from '../world/world-maps.js';
import { PLATFORMS, WALL } from '../world/world-defaults.js';
import { ENEMY, isRanged, BOSS_MOVES, bossFor } from '../enemies/enemies-index.js';
import { clamp } from '../core/core-math.js';
import { hitsForLevels } from './combat-constants.js';
import { methods as movementMethods } from '../characters/shared/character-movement.js';
import { methods as actionMethods } from './combat-actions.js';
import { methods as projectileMethods } from './combat-projectiles.js';
import { methods as defenseMethods } from './combat-defense.js';
import { methods as damageMethods } from './combat-damage.js';
import { methods as skillMethods } from './combat-skill-effects.js';
import { methods as enemyMethods } from '../enemies/shared/enemy-controller.js';
import { methods as bossMethods } from '../enemies/bosses/shared/boss-controller.js';
import { methods as resonanceMethods } from '../enemies/bosses/shared/boss-resonance.js';
export { MOVES } from '../weapons/weapons-index.js';
export { HZ, hitsForLevels } from './combat-constants.js';
export { PLATFORMS, WALL } from '../world/world-defaults.js';
export { ENEMY, BOSS_MOVES, isRanged } from '../enemies/enemies-index.js';
export { hurtbox, segmentBox } from '../core/core-collision.js';
export class Game {
  // 初始化本模块状态及依赖。
  constructor(options = {}) {
    this.options = {
      dungeonLevel: 20,
      weaponLevel: 20,
      boon: 'base',
      training: 'all',
      weapon: 'blade',
      autoRetry: true,
      debug: null,
      ...options,
    };
    this.sequence = 0;
    this.attempt = 0;
    this.history = [];
    this.events = [];
    this.frame = 0;
    this.paused = false;
    this.reset();
  }
  // 生成本次尝试内唯一编号，用于命中与事件去重。
  id() {
    return `${this.attempt}:${++this.sequence}`;
  }
  // 记录战斗反馈事件，保留有限历史以控制内存。
  emit(type, x = this.player.x, y = this.player.y + 1, text = '') {
    this.events.push({ type, x, y, text, frame: this.frame, id: this.id() });
    if (this.events.length > 160) {
      this.events.shift();
    }
  }
  // 重新初始化当前房间，清除旧攻击、控制效果和被动房内计数。
  reset(reason = 'start') {
    if (this.log) {
      this.log.outcome = reason;
      this.history.push(structuredClone(this.log));
    }
    this.attempt++;
    this.phase = 'observe';
    this.exitOpen = false;
    this.clearCount = 0;
    this.projectiles = [];
    this.moves = movesFor(this.options.weapon);
    this.build = characterBuild(this.options.character, this.options.characterConfig);
    this.retryReady = false;
    const map = MAPS[this.options.room?.layout];
    this.wall = this.options.room?.boss
      ? { left: -4, right: -3, bottom: 0, top: 0 }
      : map?.wall || WALL;
    this.platforms = this.options.room?.boss ? [] : map?.platforms || PLATFORMS;
    this.shrine = map && !this.options.room?.boss ? { ...map.shrine, used: false } : null;
    this.buffer = new Map();
    this.previous ??= {};
    this.defended = new Set();
    this.hitstop = 0;
    this.deadDelay = 0;
    this.skillFields = [];
    this.combatFrames = 0;
    this.enemyClock = 0;
    this.events = [];
    this.player = {
      x: 2,
      y: 1,
      vx: 0,
      vy: 0,
      dir: 1,
      grounded: true,
      coyote: 6,
      drop: 0,
      guard: 2,
      focus: 50,
      slow: 0,
      focusCd: 0,
      dodgeCd: 0,
      protection: 0,
      action: null,
      impact: null,
      flashUntil: 0,
      weapon: this.options.weapon,
    };
    Object.assign(this.player, {
      character: this.build.character,
      guard: this.build.maxGuard,
      maxGuard: this.build.maxGuard,
      focus: this.build.startFocus,
      skillCds: {},
      barrier: 0,
      aim: 0,
      dash: null,
      passiveParries: 0,
      passiveHeals: 0,
    });
    const hp = hitsForLevels(this.options.dungeonLevel, this.options.weaponLevel);
    const trainingSpawns = {
      lancer: [
        ['lancer', 9, 1],
        ['lancer', 25, 1],
      ],
      boar: [
        ['boar', 9, 1],
        ['boar', 26, 1],
      ],
      shaman: [
        ['shaman', 10, 3.5],
        ['shaman', 20, 6],
      ],
    };
    this.enemies = (
      this.options.room?.enemies ||
      trainingSpawns[this.options.training] || [
        ['chaser', 8, 1],
        ['chaser', 25, 1],
        ['archer', 10.5, 3.5],
        ['archer', 20, 6],
        ['shield', 17, 1],
        ['shield', 28, 1],
      ]
    ).map(([kind, x, y, elite = false], i) => ({
      id: `enemy-${i + 1}`,
      index: i,
      kind,
      x,
      y,
      elite,
      dir: -1,
      hp,
      maxHp: hp,
      alive: this.options.training === 'all' || this.options.training === kind,
      ai: true,
      state: 'idle',
      t: 0,
      stun: 0,
      stunMax: 0,
      flashUntil: 0,
      turn: 0,
      wait: 0,
      aim: null,
      attackId: null,
      initial: i === 2 ? 30 : i === 3 ? 66 : 0,
    }));
    this.boss = null;
    if (this.options.room?.boss) {
      const final = this.options.room.boss === 6;
      const profile = bossFor({ final }).data;
      const maxHp = profile.maxHp;
      this.boss = {
        id: 'boss',
        index: 0,
        kind: 'boss',
        name: profile.name,
        final,
        x: 24,
        y: 1,
        dir: -1,
        hp: maxHp,
        maxHp,
        alive: true,
        ai: true,
        state: 'idle',
        t: 0,
        stun: 0,
        stunMax: 0,
        flashUntil: 0,
        seals: 0,
        rangedHeavyHitGroups: new Set(),
        cycle: 0,
        attackId: null,
        move: null,
        zones: [],
      };
      this.enemies = [this.boss];
    }
    this.log = {
      attempt: this.attempt,
      config: { ...this.options, debug: this.options.debug ? { ...this.options.debug } : null },
      debugUsed: false,
      shrines: 0,
      actions: {},
      hits: [],
      kills: [],
      parries: { success: 0, failed: 0 },
      dodges: 0,
      focuses: 0,
      clearSeconds: null,
      death: null,
    };
    this.syncDebug();
    if (reason === 'death') {
      this.emit('restart');
    }
  }
  // 增加专注并限制最大值为100。
  gain(n) {
    this.player.focus = Math.min(100, this.player.focus + n);
  }
  // 同时校验调试总开关与指定子开关。
  debugEnabled(key) {
    return !!(this.options.debug?.enabled && this.options.debug[key]);
  }
  // 即时应用无限专注和无冷却开关。
  syncDebug() {
    if (this.options.debug?.enabled) {
      this.log.debugUsed = true;
    }
    if (this.debugEnabled('infiniteFocus')) {
      this.player.focus = 100;
    }
    if (this.debugEnabled('noCooldowns')) {
      this.player.focusCd = 0;
      this.player.dodgeCd = 0;
      for (const key of Object.keys(this.player.skillCds)) {
        this.player.skillCds[key] = 0;
      }
    }
  }
  // 推进一帧；暂停时立即返回，按固定次序更新状态。
  tick(input = {}) {
    if (this.paused) {
      return;
    }
    this.syncDebug();
    const interact = input.interact && !this.previous.interact;
    this.capture(input);
    if (this.phase === 'dead') {
      if (--this.deadDelay <= 0) {
        if (this.options.autoRetry) {
          this.reset('death');
        } else {
          this.retryReady = true;
        }
      }
      return;
    }
    if (this.phase === 'combat') {
      this.combatFrames++;
    }
    if (this.hitstop > 0) {
      this.hitstop--;
      return;
    }
    this.frame++;
    this.skillFields = this.skillFields.filter((field) => this.frame < field.expiresAt);
    const p = this.player;
    p.aim = clamp(input.aim || 0, -1, 1);
    const target = WEAPONS[p.weapon].ranged && input.aimTarget;
    p.aimTarget =
      Number.isFinite(target?.x) && Number.isFinite(target?.y)
        ? { x: target.x, y: target.y }
        : null;
    if (
      p.aimTarget &&
      (!p.action || this.moves[p.action.kind].projectile) &&
      Math.abs(p.aimTarget.x - p.x) > 0.02
    ) {
      p.dir = Math.sign(p.aimTarget.x - p.x);
      if (p.action) {
        p.action.dir = p.dir;
      }
    }
    for (const key of ['slow', 'focusCd', 'dodgeCd', 'protection', 'drop', 'barrier', 'castTime']) {
      if (p[key] > 0) {
        p[key]--;
        if (key === 'slow' && !p.slow) {
          this.emit('focus-end');
        }
      }
    }
    for (const key of Object.keys(p.skillCds)) {
      if (p.skillCds[key] > 0) {
        p.skillCds[key]--;
      }
    }
    if (p.action) {
      const a = p.action;
      a.t++;
      if (this.moves[a.kind].range && a.t === this.moves[a.kind].start) {
        this.emit('swing', p.x, p.y + 1, a.kind);
      }
      const m = this.moves[a.kind];
      if (m.projectile && a.t === m.start) {
        this.fire(
          m.power,
          a.kind === 'heavy' ? 'heavy' : 'ranged',
          shotSpreads(m),
          m.speed,
          m.pierce || 0,
          this.options.weapon,
          m.life,
        );
      }
      if (a.t >= (a.finish ?? this.moves[a.kind].end)) {
        if (a.kind === 'parry' && !a.success) {
          this.log.parries.failed++;
          this.emit('parry-fail');
        }
        p.action = null;
        if (a.kind === 'light1' && a.combo) {
          this.begin('light2');
        }
      }
    }
    if (!p.action && input.move && !p.aimTarget) {
      p.dir = Math.sign(input.move);
    }
    this.inputs(input);
    if (p.action) {
      p.action.previousPosition = { x: p.x, y: p.y, t: p.action.t };
    }
    this.movePlayer(input.move || 0);
    if (
      interact &&
      this.shrine &&
      !this.shrine.used &&
      p.grounded &&
      !p.action &&
      Math.abs(p.x - this.shrine.x) < 1.25 &&
      Math.abs(p.y - this.shrine.y) < 0.1
    ) {
      this.shrine.used = true;
      p.guard = Math.min(p.maxGuard, p.guard + 1);
      this.gain(40);
      this.log.shrines++;
      this.emit('shrine', this.shrine.x, this.shrine.y + 1);
    }
    if (this.phase === 'observe' && p.x >= 4) {
      this.phase = 'combat';
      this.emit('encounter', 16, 10);
    }
    const rate = p.slow > 0 ? 0.4 : 1;
    if (this.phase === 'combat') {
      this.enemyClock += rate;
      this.updateEnemies(rate);
    }
    this.separateBodies();
    this.moveProjectiles(rate);
    this.resolveParry();
    this.resolvePlayerAttack();
    if (this.phase === 'combat' && this.enemies.every((e) => !e.alive)) {
      this.phase = 'clear';
      this.exitOpen = true;
      this.clearCount++;
      this.projectiles = this.projectiles.filter((a) => a.owner === 'player');
      this.log.clearSeconds = this.combatFrames / 60;
      this.emit('clear', 16, 8);
    }
    if (this.phase === 'combat') {
      this.resolveEnemyHits();
    }
    if (this.phase === 'clear' && p.x > 30) {
      this.phase = 'complete';
    }
  }
  // 导出独立快照，供试玩记录和远征账本使用。
  report() {
    return {
      version: '0.7.0',
      stage: this.options.room ? 'DEMO_BATTLE' : 'W0',
      spec: '2026-12-05 v0.1',
      debug: this.options.debug ? { ...this.options.debug } : null,
      history: this.history,
      current: { ...this.log, seconds: this.combatFrames / 60 },
      attempts: this.attempt,
    };
  }
}
// 方法组共享同一个 Game 实例；保持安装顺序，避免改变原有覆盖优先级。
// movement: 玩家与平台；actions: 输入缓存；projectiles/defense/damage: 命中结算；
// skills/controls/passives: 角色效果；enemies/bosses/resonance: 敌人状态机。
Object.assign(
  Game.prototype,
  passiveMethods,
  controlMethods,
  movementMethods,
  actionMethods,
  projectileMethods,
  defenseMethods,
  damageMethods,
  skillMethods,
  enemyMethods,
  bossMethods,
  resonanceMethods,
);

// 攻击、闪避与招架的起手和输入缓存；只有F技能可进入施放流程。
export const methods = {
  // 判断动作是否处于有效帧区间。
  active(action = this.player.action) {
    const m = action && this.moves[action.kind];
    return !!m && action.t >= m.start && action.t < m.start + m.active;
  },
  // 判断玩家当前是否没有动作。
  idle() {
    return !this.player.action;
  },
  // 建立新动作及命中集合，并记录动作次数。
  begin(kind) {
    const p = this.player;
    p.action = {
      kind,
      t: 0,
      id: this.id(),
      dir: p.dir,
      hits: new Set(),
      success: false,
      combo: false,
    };
    this.log.actions[kind] = (this.log.actions[kind] || 0) + 1;
    if (kind === 'dodge') {
      p.dodgeCd = this.debugEnabled('noCooldowns') ? 0 : this.options.boon === 'swift' ? 33 : 42;
      this.emit('dodge');
    }
    if (kind === 'parry') {
      this.emit('parry-start');
    }
  },
  // 缓存新按下的输入，长按不重复触发。
  capture(input) {
    for (const key of ['dodge', 'parry', 'skill2', 'heavy', 'light', 'jump']) {
      if (input[key] && !this.previous[key]) {
        if (
          key === 'light' &&
          this.player.action?.kind === 'light1' &&
          this.player.action.t >=
            Math.max(this.moves.light1.start + this.moves.light1.active, this.moves.light1.end - 9)
        ) {
          this.player.action.combo = true;
        } else {
          this.buffer.set(key, this.frame + 6);
        }
      }
    }
    this.previous = { ...input };
    for (const [key, expiry] of this.buffer) {
      if (expiry < this.frame) {
        this.buffer.delete(key);
      }
    }
  },
  // 按优先级消费动作缓存，校验地面、冷却和取消条件。
  inputs(input) {
    const p = this.player;
    const a = p.action;
    if (p.dash) {
      return;
    }
    for (const key of ['dodge', 'parry', 'skill2', 'heavy', 'light', 'jump']) {
      if (!this.buffer.has(key)) {
        continue;
      }
      if (
        key === 'dodge' &&
        p.grounded &&
        !p.dodgeCd &&
        (!a || (this.moves[a.kind].cancel !== undefined && a.t >= this.moves[a.kind].cancel))
      ) {
        if (input.move) {
          p.dir = Math.sign(input.move);
        }
        this.begin('dodge');
        this.buffer.delete(key);
        break;
      }
      if (a) {
        continue;
      }
      if (key === 'parry') {
        this.begin('parry');
        this.buffer.delete(key);
        break;
      }
      if (key === 'skill2' && this.castSkill(1)) {
        this.buffer.delete(key);
        break;
      }
      if (key === 'heavy' && p.grounded) {
        this.begin('heavy');
        this.buffer.delete(key);
        break;
      }
      if (key === 'light') {
        this.begin(p.grounded ? 'light1' : 'air');
        this.buffer.delete(key);
        break;
      }
      if (key === 'jump' && (p.grounded || p.coyote > 0)) {
        if (input.down && this.platforms.some((s) => Math.abs(p.y - s.y) < 0.01)) {
          p.drop = 12;
          p.grounded = false;
          p.y -= 0.05;
          p.coyote = 0;
        } else {
          p.vy = 12;
          p.grounded = false;
          p.coyote = 0;
          this.emit('jump');
        }
        this.buffer.delete(key);
        break;
      }
    }
  },
};

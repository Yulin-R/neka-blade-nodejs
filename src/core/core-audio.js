// 将战斗事件合成为短音效；首次用户操作后才解锁浏览器音频。
export class Audio {
  // 初始化本模块状态及依赖。
  constructor() {
    this.enabled = true;
    this.context = null;
    this.volume = 0.12;
  }
  // 用户操作后创建或恢复音频上下文。
  unlock() {
    if (!this.context) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        this.context = new C();
      }
    }
    this.context?.resume();
  }
  // 根据事件选择波形、频率和包络合成音效。
  play(type) {
    if (!this.enabled || !this.context || this.context.state !== 'running') {
      return;
    }
    const notes = {
      swing: [420, 110, 0.07, 'triangle'],
      hit: [170, 55, 0.09, 'sawtooth'],
      kill: [290, 75, 0.14, 'triangle'],
      block: [1250, 730, 0.12, 'square'],
      break: [190, 52, 0.2, 'sawtooth'],
      parry: [1100, 1700, 0.16, 'sine'],
      hurt: [95, 40, 0.18, 'sawtooth'],
      death: [150, 35, 0.15, 'triangle'],
      focus: [360, 880, 0.25, 'sine'],
      'aim-lock': [680, 680, 0.045, 'sine'],
      warning: [260, 390, 0.06, 'sine'],
      shot: [680, 180, 0.07, 'triangle'],
      clear: [440, 880, 0.6, 'sine'],
      dodge: [180, 75, 0.08, 'triangle'],
      evade: [600, 950, 0.12, 'sine'],
      jump: [150, 230, 0.05, 'sine'],
    };
    notes['focus-end'] = [880, 360, 0.18, 'sine'];
    notes.restart = [330, 660, 0.12, 'sine'];
    notes.skill = [520, 1260, 0.18, 'sine'];
    notes.shrine = [540, 1360, 0.5, 'sine'];
    notes['lethal-warning'] = [150, 420, 0.45, 'square'];
    notes.thunder = [80, 25, 0.3, 'sawtooth'];
    notes.resonance = [700, 1400, 0.22, 'sine'];
    notes['core-open'] = [500, 1800, 0.5, 'triangle'];
    notes.execute = [1400, 180, 0.4, 'triangle'];
    const note = notes[type];
    if (!note) {
      return;
    }
    const [from, to, duration, wave] = note;
    const t = this.context.currentTime;
    const o = this.context.createOscillator();
    const gain = this.context.createGain();
    o.type = wave;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + duration);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(this.volume * (wave === 'square' ? 0.3 : 1), t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    o.connect(gain);
    gain.connect(this.context.destination);
    o.start(t);
    o.stop(t + duration + 0.01);
  }
}

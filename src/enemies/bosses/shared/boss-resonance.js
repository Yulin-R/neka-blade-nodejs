// 累计招架/反弹共鸣，三次共鸣开启180帧核心暴露窗口。
export const methods = {
  // 累积共鸣并在达到三次时开启暴露。
  resonate(b) {
    if (b.state === 'exposed') {
      return;
    }
    b.seals = Math.min(3, b.seals + 1);
    this.emit('resonance', b.x, b.y + 2, `${b.seals} / 3`);
    if (b.seals === 3) {
      b.state = 'exposed';
      b.t = 0;
      b.stun = 180;
      b.stunMax = 180;
      b.rangedHeavyHitGroups = new Set();
      this.emit('core-open', b.x, b.y + 2);
    }
  },
};

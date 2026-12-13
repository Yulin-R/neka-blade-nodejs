// 古木之心成功招架计数及房内治疗上限；计数在新房和重开时清零。
// 被动的房内计数独立于存档，重开和进入下一房时由Game.reset清零。
export const methods = {
  applyParryPassive() {
    const p = this.player;
    const b = this.build;
    // 只有实际成功招架、护势未满且本房治疗额度尚有剩余时才累计。
    if (!b.parriesPerHeal || p.guard >= p.maxGuard || p.passiveHeals >= b.healsPerRoom) {
      return;
    }
    if (++p.passiveParries >= b.parriesPerHeal) {
      p.passiveParries = 0;
      p.passiveHeals++;
      p.guard = Math.min(p.maxGuard, p.guard + 1);
      this.emit('passive-heal', p.x, p.y + 1, '古木之心 · 护势 +1');
    }
  },
};

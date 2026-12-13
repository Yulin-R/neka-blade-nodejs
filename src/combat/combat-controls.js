// 控制范围、领域时间倍率、单体移动限制及高速冲刺碰撞；攻击与位移分别计算。
import { hurtbox, segmentBox } from '../core/core-collision.js';
// 控制效果使用模拟帧到期时间；暂停和命中停顿不会消耗持续时间。
export const methods = {
  // 先按世界距离和可选扇形筛目标，再由墙体视线阻挡控制效果。
  skillTargetInRange(e, radius, halfAngle = null) {
    const p = this.player;
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    if (!e.alive || Math.hypot(dx, dy) > radius) {
      return false;
    }
    if (halfAngle !== null && Math.atan2(Math.abs(dy), dx * p.dir) > halfAngle) {
      return false;
    }
    return segmentBox(p.x, p.y + 0.9, e.x, e.y + 0.9, this.wall) === null;
  },
  // 星域是固定地点的领域，离开立即恢复；取最强减速，不将多个领域连乘。
  enemyActionRate(e, globalRate) {
    let local = 1;
    for (const f of this.skillFields) {
      if (this.frame < f.expiresAt && Math.hypot(e.x - f.x, e.y - f.y) <= f.radius) {
        local = Math.min(local, e.kind === 'boss' ? f.bossActionRate : f.actionRate);
      }
    }
    return globalRate * local;
  },
  // 定身／风缚仅影响位移，攻击计时仍由enemyActionRate决定。
  enemyMovementRate(e, actionRate) {
    if (this.frame < (e.rootUntil || 0)) {
      return 0;
    }
    return actionRate * (this.frame < (e.moveSlowUntil || 0) ? e.moveSlowRate : 1);
  },
  // 保存移动减速与到期帧；不改攻击动作计时，也不修改已经发射的弹体。
  applyMovementSlow(e, rate, duration) {
    e.moveSlowRate = rate;
    e.moveSlowUntil = this.frame + duration;
  },
  // 冲刺按整条位移线检测身体，防止单帧高速越过敌人。
  dashEndX(x) {
    const p = this.player;
    const dx = x - p.x;
    let first = 1;
    for (const e of this.enemies) {
      if (e.alive && (e.x - p.x) * dx > 0) {
        const box = hurtbox(e);
        box.left -= 0.35;
        box.right += 0.35;
        const t = segmentBox(p.x, p.y + 0.9, x, p.y + 0.9, box);
        if (t !== null) {
          first = Math.min(first, t);
        }
      }
    }
    return p.x + dx * first;
  },
};

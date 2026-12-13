// 将远征账本与当前房间连接，处理清房推进、死亡复起及报告。
import { Game } from '../combat/combat-controller.js';
import { Expedition } from '../progression/expedition-controller.js';
import { battleOptions } from '../world/dungeons/ancient-court/ancient-court-rooms.js';

// The session advances only after actual combat clear and walking through the exit.
export class Session {
  // 初始化本模块状态及依赖。
  constructor(options = {}) {
    this.debug = options.debug ?? null;
    this.run = new Expedition(options);
    this.battles = [];
    this.loadBattle();
  }
  // 按远征当前房间创建战斗，使用已锁定人物配置。
  loadBattle() {
    this.game = new Game({ ...battleOptions(this.run), debug: this.debug });
    this.battleId = this.run.roomId;
  }
  // 推进一帧；暂停时立即返回，按固定次序更新状态。
  tick(input = {}) {
    if (this.run.stage === 'result' || ['node', 'checkpoint'].includes(this.run.stage)) {
      return;
    }
    this.game.tick(input);
    if (this.game.retryReady) {
      this.death(this.game.log.death?.source);
      return;
    }
    if (this.game.phase === 'clear' || this.game.phase === 'complete') {
      if (this.run.stage === 'combat') {
        this.run.clearRoom();
      } else if (this.run.stage === 'boss') {
        this.run.clearBoss();
      }
    }
    if (this.game.phase === 'complete') {
      this.battles.push({ room: this.battleId, ...this.game.report() });
      this.run.advance();
      if (this.run.stage === 'combat') {
        this.loadBattle();
      } else {
        this.game.paused = true;
      }
    }
  }
  // 记入死亡账本并消耗复起，耗尽时进入结算。
  death(source = '主动重试') {
    if (!['combat', 'boss'].includes(this.run.stage)) {
      return false;
    }
    const result = this.run.die(source);
    if (result.retry) {
      this.game.reset('death');
    } else {
      this.battles.push({ room: this.battleId, ...this.game.report() });
      this.game.paused = true;
    }
    return result.retry;
  }
  // 按训练或远征规则主动重试。
  retry() {
    if (!['combat', 'boss'].includes(this.run.stage) || this.game.phase === 'dead') {
      return false;
    }
    this.game.log.death = { source: '主动重试', frame: this.game.frame };
    return this.death('主动重试');
  }
  // 处理整备点构筑选择和继续/撤离。
  choose(build, action) {
    if (!this.run.choose(build, action)) {
      return false;
    }
    if (['combat', 'boss'].includes(this.run.stage)) {
      this.loadBattle();
    }
    return true;
  }
  // 从首领后检查点进入下一层。
  continue() {
    if (!this.run.continue()) {
      return false;
    }
    this.loadBattle();
    return true;
  }
  // 仅在允许撤离的节点执行永久收益结算。
  withdraw() {
    return this.run.withdraw();
  }
  // 导出独立快照，供试玩记录和远征账本使用。
  report() {
    return {
      version: '0.5.1',
      stage: 'DEMO',
      debug: this.debug ? { ...this.debug } : null,
      ledger: this.run.report(),
      battles: [
        ...this.battles,
        ...(['combat', 'boss', 'exit', 'boss-exit'].includes(this.run.stage)
          ? [{ room: this.battleId, ...this.game.report() }]
          : []),
      ],
    };
  }
}

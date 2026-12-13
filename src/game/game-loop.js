// 固定60Hz逻辑循环，单独累计真实战斗时间、暂停时间和渲染帧。
const SIMULATION_STEP = 1 / 60;
const MAX_FRAME_DELTA = 0.1;

/**
 * context 通过 getter 提供当前 game/started，通过 visualFrame setter 写回渲染时钟。
 * input 负责读取/消费输入；step 负责模拟；其余回调只处理界面与绘制。
 * 手动模式交给测试推进，不累计真实战斗时间。
 */
export function createGameLoop(context, manual = false) {
  let manualClock = manual;
  let previousTime = 0;
  let accumulator = 0;
  let timedGame = context.game;
  let timedAttempt = context.game.attempt;
  let realSeconds = 0;
  let pausedSeconds = 0;
  function resetEncounterClock() {
    if (timedGame !== context.game || timedAttempt !== context.game.attempt) {
      timedGame = context.game;
      timedAttempt = context.game.attempt;
      realSeconds = 0;
      pausedSeconds = 0;
    }
  }

  function recordEncounterTime(rawDelta) {
    if (!manualClock && context.started && context.game.phase === 'combat') {
      if (context.game.paused) {
        pausedSeconds += rawDelta;
      } else {
        realSeconds += rawDelta;
      }
      context.game.log.realSeconds = realSeconds;
      context.game.log.pausedSeconds = pausedSeconds;
    }
  }

  function advanceSimulation(delta, controls) {
    if (!manualClock && context.started && !context.game.paused) {
      accumulator += delta;
      while (accumulator >= SIMULATION_STEP) {
        context.step(controls);
        context.input.consume();
        accumulator -= SIMULATION_STEP;
      }
      if (
        ['clear', 'complete'].includes(context.game.phase) &&
        context.game.log.realClearSeconds === undefined
      ) {
        context.game.log.realClearSeconds = realSeconds;
      }
    } else {
      accumulator = 0;
    }
  }

  // 保持原顺序：读取输入 → 菜单/快捷键 → 实际计时 → 固定步长模拟 → 绘制。
  function loop(time) {
    const controls = context.input.read();
    context.navigateMenus();
    context.handleShortcuts();
    const rawDelta = previousTime ? (time - previousTime) / 1000 : 0;
    const delta = Math.min(rawDelta, MAX_FRAME_DELTA);
    previousTime = time;
    resetEncounterClock();
    recordEncounterTime(rawDelta);
    advanceSimulation(delta, controls);
    if (!manualClock && !context.game.paused) {
      context.visualFrame += delta * 60;
    }
    context.draw();
    requestAnimationFrame(loop);
  }
  return {
    start() {
      requestAnimationFrame(loop);
    },
    reset() {
      accumulator = 0;
    },
    setManual(value) {
      manualClock = value;
      accumulator = 0;
    },
  };
}

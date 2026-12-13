import { WEAPONS } from '../../weapons/weapons-index.js';
import { QUALITIES } from '../../weapons/weapon-qualities.js';
import { CHARACTERS } from '../../characters/characters-index.js';
import { failureRate } from '../../progression/expedition-controller.js';
import { FLOORS } from '../../world/dungeons/ancient-court/ancient-court-rooms.js';
import { writeProfile } from '../../save/save-storage.js';
import { amount } from '../ui-format.js';
// 整备抽奖、撤离风险及最终收益界面；永久收藏只在结算时更新。
/**
 * context.session/savedSession 通过 getter 读取最新远征与已保存标记。
 * setProfile/markSessionSaved 显式写回入口状态；refreshCollection 更新菜单。
 * $/input 只负责面板元素与输入清理。存档失败继续使用原有界面提示。
 */
export function createResultsUI(context) {
  const { refreshCollection, $, input } = context;

  // 按难度和下一层生成撤离风险说明。
  function riskText(run) {
    if (run.difficulty === 'hard') {
      return `高难：继续不会结算。每次死亡都清空当时全部未结算武器进度（当前 ${amount(run.pendingTotal)} 点），包括可复起的死亡。已带出的收藏不受影响。剩余复起 ${run.revives} 次。`;
    }
    const next =
      run.stage === 'checkpoint'
        ? 4
        : run.floor === 3 || run.floor === 6
          ? run.floor
          : run.floor + 1;
    const forfeited = run.pending.filter((r) => r.floor >= next).reduce((n, r) => n + r.amount, 0);
    const eligible = run.pendingTotal - forfeited;
    const rate = failureRate(next);
    const kept = Math.round(eligible * (1 - rate) * 100) / 100;
    return `继续不会结算。若在第 ${next} 层最终失败：${forfeited ? `该层 ${amount(forfeited)} 点不带出；` : ''}此前 ${amount(eligible)} 点扣 ${rate * 100}%，保留 ${amount(kept)} 点。普通可复起死亡不扣奖励；剩余复起 ${run.revives} 次。`;
  }
  // 显示本层抽奖、局内构筑和继续/撤离按钮。
  function showNode() {
    const r = context.session.run;
    const checkpoint = r.stage === 'checkpoint';
    const floor = FLOORS[r.floor - 1];
    $('node-title').textContent = checkpoint
      ? '断碑之后 · 仍可归来'
      : `第 ${r.floor} 层 · ${floor.name}整备点`;
    const loot = r.pending.find((item) => item.floor === r.floor);
    const q = loot && QUALITIES[loot.quality];
    $('node-flavor').textContent = checkpoint
      ? '断碑守卫已倒下。第 4 层以后，守阵将更加密集。'
      : '守卫留下了一份武器收藏。带回守望营地，下一趟便可使用。';
    $('node-reward').textContent = checkpoint
      ? '首领已击败 · 本层进度继续保持未结算'
      : loot
        ? `本层抽取：${q.name} · ${WEAPONS[loot.weapon].name} +100点`
        : '本层奖励已在高难死亡中丢失';
    $('node-reward').style.color = q?.color || '';
    $('node-loot').classList.toggle('hidden', checkpoint || !loot);
    if (loot) {
      $('node-loot').style.setProperty('--quality', q.color);
      $('node-loot').innerHTML =
        `<span class="loot-icon">${{ blade: '╱', glaive: '⚔', bow: '➶', staff: '✦', rapier: '➝', hammer: '⚒' }[loot.weapon]}</span><div><small>${q.name} · 随机武器收藏</small><b>${WEAPONS[loot.weapon].name}</b><span>${WEAPONS[loot.weapon].description}</span></div><strong>+1<small>100 点 · 尚未带出</small></strong>`;
    }
    $('node-total').textContent = `未结算合计 ${amount(r.pendingTotal)} 点`;
    $('node-total').title = r.pending
      .map(
        (item) =>
          `${QUALITIES[item.quality].name}${WEAPONS[item.weapon].name} ${amount(item.amount)}`,
      )
      .join(' / ');
    $('build-picker').classList.toggle('hidden', checkpoint);
    const checked = document.querySelector(
      `input[name=build][value=${r.build === 'base' ? 'swift' : r.build}]`,
    );
    if (checked) {
      checked.checked = true;
    }
    $('node-risk').textContent = riskText(r);
    $('withdraw').classList.toggle('hidden', r.floor === 6);
    $('continue-run').innerHTML = checkpoint
      ? '进入第 4 层 <span>→</span>'
      : r.floor === 3
        ? '挑战断碑守卫 <span>→</span>'
        : r.floor === 6
          ? '挑战古树王庭 <span>→</span>'
          : '继续深入 <span>→</span>';
    $('node-dialog').classList.remove('hidden');
    input.clear();
    (r.floor === 6 ? $('continue-run') : $('withdraw')).focus();
  }
  // 展示实际结算结果，保存永久收藏并防止重复写入。
  function showResult() {
    const r = context.session.run;
    const res = r.result;
    const profile = structuredClone(r.profile);
    context.setProfile(profile);
    let saved = true;
    if (context.savedSession !== context.session) {
      try {
        writeProfile(profile);
      } catch {
        saved = false;
      }
      context.markSessionSaved(context.session);
    }
    $('result-title').textContent = {
      victory: '王庭静息 · 远征完成',
      withdraw: '平安归来 · 全额带出',
      failure: '远征止步 · 收获结算',
    }[res.outcome];
    $('result-summary').textContent =
      `${r.difficulty === 'hard' ? '高难' : '普通'} · ${CHARACTERS[r.character].name} · ${QUALITIES[r.quality].name}${WEAPONS[r.weapon].name} · 第 ${res.floor} 层 · 清理 ${res.rooms} 个战斗房 · 死亡 ${res.deaths} 次`;
    $('result-stats').innerHTML =
      `<div><span>本次带出</span><b>+${amount(res.kept)}</b><small>武器收藏进度</small></div><div><span>结算损失</span><b>${amount(res.lost)}</b><small>含失败层不发放 ${amount(res.forfeited)}</small></div><div><span>高难死亡已丢失</span><b>${amount(res.deathLoss)}</b><small>已结算收藏始终保留</small></div>`;
    $('result-rule').textContent =
      res.outcome === 'failure'
        ? `${r.deaths.at(-1)?.source || '势尽'}。${r.difficulty === 'hard' ? '高难每次死亡按100%丢失当时全部未结算奖励。' : `第 ${res.floor} 层最终失败扣除率 ${res.rate * 100}%；此前有效奖励 ${amount(res.eligible)} 点，扣除 ${amount(res.eligible - res.kept)} 点，保留 ${amount(res.kept)} 点。`}本次临时构筑已清除。`
        : '当前未结算奖励已全额转为永久收藏，本次临时构筑已清除。';
    $('result-collection').textContent =
      `${r.settled.map((item) => `${QUALITIES[item.quality].name}${WEAPONS[item.weapon].name} +${amount(item.amount)}点`).join('；') || '本次没有武器带出'}。${CHARACTERS[r.character].name}天赋点 +${res.talentPoints}。回守望营地配置。${saved ? '已保存在本机浏览器。' : '本机保存失败，请导出记录；当前页面仍保留收藏。'}`;
    $('result-dialog').classList.remove('hidden');
    $('back-title').focus();
    input.clear();
    refreshCollection();
  }
  return { riskText, showNode, showResult };
}

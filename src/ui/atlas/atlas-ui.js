import { FLOORS } from '../../world/dungeons/ancient-court/ancient-court-rooms.js';
import { MAPS } from '../../world/world-maps.js';
import { amount } from '../ui-format.js';
// 显示六层远征路线、当前地形、探索奖励和敌人应对提示。
// 创建地图界面更新接口。
export function createAtlasUI(context) {
  const { $ } = context;

  // 按当前远征位置展示各层路线和地形。
  function renderAtlas() {
    const r = context.session?.run;
    const layout = MAPS[context.game.options.room?.layout];
    $('atlas-summary').textContent = r
      ? '第 ' +
        r.floor +
        ' 层 · ' +
        (context.game.boss ? '首领' : '第 ' + r.room + ' 房') +
        ' · 剩余复起 ' +
        r.revives +
        ' · 未结算 ' +
        amount(r.pendingTotal) +
        ' 点'
      : '单房训练 · 无永久奖励';
    $('atlas-route').innerHTML = FLOORS.map((floor, i) => {
      const f = i + 1;
      const done = r && f < r.floor;
      const current = r && f === r.floor;
      const rooms = [1, 2, 3]
        .map((n) => {
          const clear = r?.claimedRooms.has('f' + f + '-r' + n);
          const here =
            current &&
            !context.game.boss &&
            r.room === n &&
            !['node', 'checkpoint', 'result'].includes(r.stage);
          return (
            '<span class="atlas-stop ' +
            (clear ? 'done ' : '') +
            (here ? 'current' : '') +
            '">' +
            (clear ? '✓' : here ? '●' : n) +
            '</span>'
          );
        })
        .join('<i>—</i>');
      return (
        '<article class="atlas-floor ' +
        (done ? 'done' : current ? 'current' : 'future') +
        '"><b>' +
        f +
        ' · ' +
        floor.name +
        '</b><div>' +
        rooms +
        '<i>→</i><span class="atlas-stop ' +
        (r?.claimedNodes.has(f) ? 'done' : '') +
        '">抽取</span>' +
        (f === 3 || f === 6
          ? '<i>→</i><span class="atlas-stop ' +
            (r?.claimedRooms.has('f' + f + '-boss')
              ? 'done'
              : current && context.game.boss
                ? 'current'
                : '') +
            '">首领</span>'
          : '') +
        '</div></article>'
      );
    }).join('');
    $('atlas-room-name').textContent = context.game.boss ? '首领圣所' : layout?.name || '训练场';
    $('atlas-room').innerHTML = $('minimap')
      .querySelector('svg')
      .innerHTML.replace(/ id="[^"]*"/g, '');
    const tips = {
      chaser: '追击者：快斩打断或迎面招架。',
      shield: '盾卫：重斩破盾、绕背或招架。',
      archer: '弩手：虚线追踪、实线锁定，可反弹。',
      lancer: '棘枪卫：远刺提前锁向，绕背或招架。',
      boar: '苔甲兽：蓄势后直线冲锋，跳跃、闪避或招架。',
      shaman: '孢灯术士：三向慢弹，借墙挡弹或反弹。',
      boss: '首领：读预警，招架 / 反弹三共鸣后处决。',
    };
    $('atlas-enemies').textContent = [...new Set(context.game.enemies.map((e) => e.kind))]
      .map((k) => tips[k])
      .join(' ');
  }
  return { renderAtlas };
}

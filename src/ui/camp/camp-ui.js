// 营地人物、被动二选一、F主动单选、天赋与品质装备；配置随角色自动保存。
import {
  PASSIVES,
  CHARACTERS,
  SKILLS,
  TALENTS,
  characterBuild,
} from '../../characters/characters-index.js';
import { WEAPONS, WEAPON_GUIDES, damageForQuality } from '../../weapons/weapons-index.js';
import { QUALITIES } from '../../weapons/weapon-qualities.js';
import {
  collectionPoints,
  collectionCount,
  ownedQuality,
} from '../../weapons/weapon-collection.js';
import { writeProfile } from '../../save/save-storage.js';
import { amount } from '../ui-format.js';
/**
 * @param {object} context 入口提供的实时状态；静态配置由本模块直接导入。
 * @param {function(string): HTMLElement} context.$ 按 id 查找界面元素。
 * @param {object} context.game 当前战斗，读取暂停状态并在进出营地时更新。
 * @param {object} context.profile 当前档案，saveCamp 更新其中的 loadout。
 * @param {string} context.selectedCharacter 当前角色。
 * @param {string} context.selectedWeapon 当前装备。
 * @param {string} context.selectedQuality 当前品质。
 * @param {string} context.previewWeapon 菜单中预览的武器。
 * @param {boolean} context.started 是否已经出征。
 * @param {function(string): void} context.setPreviewWeapon 关闭营地后恢复装备预览。
 * @param {object} context.renderer 营地场景绘制器。
 * @param {object} context.input 关闭面板时清理输入。
 */
export function createCampUI(context) {
  const { $, renderer, input } = context;

  // 更新主菜单武器预览、解锁状态及人物/被动/F技能摘要。
  function refreshCollection() {
    const picker = $('weapon-select');
    picker.innerHTML = Object.entries(WEAPONS)
      .map(
        ([id, w]) =>
          `<option value="${id}">${w.name} · ${collectionCount(context.profile, id) > 0 ? '已解锁' : '未解锁'}</option>`,
      )
      .join('');
    picker.value = context.previewWeapon;
    const weapon = WEAPONS[context.previewWeapon];
    const guide = WEAPON_GUIDES[context.previewWeapon];
    const moves = weapon.moves;
    const owned = collectionCount(context.profile, context.previewWeapon) > 0;
    const quality = owned ? context.selectedQuality : 'common';
    const damageLabel = (move) =>
      QUALITIES[quality].name + '伤害' + amount(damageForQuality(move.power, quality));
    const seconds = (frames) => Number((frames / 60).toFixed(2));
    $('weapon-role').textContent = weapon.description;
    $('weapon-light').textContent =
      `${guide.light} · ${damageLabel(moves.light1)}／${amount(damageForQuality(moves.light2.power, quality))} · 起手${seconds(moves.light1.start)}秒${weapon.ranged ? '' : ` · 距离${moves.light1.range}／${moves.light2.range}`}`;
    $('weapon-heavy').textContent =
      `${guide.heavy} · ${damageLabel(moves.heavy)} · 起手${seconds(moves.heavy.start)}秒 · 总时长${seconds(moves.heavy.end)}秒${weapon.ranged ? '' : ` · 距离${moves.heavy.range}`}`;
    $('weapon-boss').textContent = guide.boss;
    const progress = Math.max(...Object.values(context.profile.collection[context.previewWeapon]));
    $('weapon-status').textContent = owned
      ? `已装备：${QUALITIES[context.selectedQuality].name} · 伤害×${QUALITIES[context.selectedQuality].power}；品质可在营地切换。`
      : `未解锁 · 单一品质最高进度${amount(progress)}/100点；随机带出后可装备。`;
    $('weapon-status').classList.toggle('locked', !owned);
    $('start').disabled = !owned;
    $('training-start').disabled = !owned;
    $('collection-title').textContent = Object.keys(WEAPONS)
      .map((w) => `${WEAPONS[w].name} ×${collectionCount(context.profile, w)}`)
      .join(' · ');
    $('collection-progress').textContent = Object.keys(WEAPONS)
      .map((w) => `${WEAPONS[w].name} ${amount(collectionPoints(context.profile, w))}点`)
      .join(' / ');
    const c = context.profile.characters[context.selectedCharacter];
    $('loadout-summary').textContent =
      `${CHARACTERS[context.selectedCharacter].name} · ${QUALITIES[context.selectedQuality].name}${WEAPONS[context.selectedWeapon].name} · ${PASSIVES[c.passive].name} · F：${SKILLS[c.skill].name}`;
  }
  // 把各角色设置与装备保存到同一浏览器档案。
  function saveCamp() {
    context.profile.loadout = {
      character: context.selectedCharacter,
      weapon: context.selectedWeapon,
      quality: context.selectedQuality,
    };
    try {
      writeProfile(context.profile);
      $('camp-save-status').textContent = '整备已保存到本机浏览器。';
    } catch {
      $('camp-save-status').textContent = '本机保存失败，配置仍在当前页面有效。';
    }
  }
  // 刷新角色、被动选项、F技能说明、天赋与品质列表。
  function renderCamp() {
    const config = context.profile.characters[context.selectedCharacter];
    const c = CHARACTERS[context.selectedCharacter];
    const build = characterBuild(context.selectedCharacter, config);
    $('character-picker').innerHTML = Object.entries(CHARACTERS)
      .map(
        ([id, c]) =>
          `<button class="character-card ${id === context.selectedCharacter ? 'selected' : ''}" data-character="${id}" aria-pressed="${id === context.selectedCharacter}" style="--hero:${c.color}"><b>${c.name}</b><small>${c.title}</small></button>`,
      )
      .join('');
    $('passive-select').innerHTML = c.passives
      .map((id) => `<option value="${id}">${PASSIVES[id].name}</option>`)
      .join('');
    $('passive-select').value = config.passive;
    $('character-passive').textContent = PASSIVES[config.passive].description;
    renderer.drawCamp($('camp-scene'), context.selectedCharacter, context.selectedWeapon);
    $('skill-slot-1').innerHTML = c.skills
      .map((id) => `<option value="${id}">${SKILLS[id].name}</option>`)
      .join('');
    $('skill-slot-1').value = config.skill;
    $('skill-descriptions').innerHTML = c.skills
      .map((id) => {
        const s = SKILLS[id];
        return `<article class="skill-description ${config.skill === id ? 'equipped' : ''}"><b>${s.name} <small>${config.skill === id ? '已铭刻' : '备选'}</small></b><p>${s.description}</p><small>${Math.max(0, s.cost - build.costReduction)}专注 · ${((s.cooldown * build.cooldown) / 60).toFixed(1)}秒冷却</small></article>`;
      })
      .join('');
    $('talent-points').textContent = `可用 ${config.points} 点`;
    $('talent-tree').innerHTML = TALENTS.map((t) => {
      const learned = config.talents.includes(t.id);
      const locked = !t.requires.every((r) => config.talents.includes(r));
      return `<button data-talent="${t.id}" class="talent ${learned ? 'learned' : ''}" style="--row:${t.row}" ${learned || locked || config.points < t.cost ? 'disabled' : ''}><small>${t.requires.length ? `↑ ${t.requires.map((r) => TALENTS.find((t) => t.id === r).name).join(' + ')}` : '起点'}</small><b>${t.name} ${learned ? '✓' : `${t.cost}点`}</b><span>${t.description}</span></button>`;
    }).join('');
    $('camp-weapons').innerHTML = Object.entries(WEAPONS)
      .map(
        ([id, w]) =>
          `<article class="armory-card ${id === context.selectedWeapon ? 'selected' : ''}"><b>${w.name}</b><p>${w.description}</p>${Object.entries(
            QUALITIES,
          )
            .map(([q, v]) => {
              const points = context.profile.collection[id][q];
              const owned = ownedQuality(context.profile, id, q);
              return `<button data-weapon="${id}" data-quality="${q}" style="--quality:${v.color}" ${owned ? '' : 'disabled'} class="quality-pick ${context.selectedWeapon === id && context.selectedQuality === q ? 'equipped' : ''}">${v.name} ×${Math.floor(points / 100)} <small>${amount(points % 100)}/100${context.selectedWeapon === id && context.selectedQuality === q ? ' · 已装备' : ''}</small></button>`;
            })
            .join('')}</article>`,
      )
      .join('');
    refreshCollection();
  }
  // 进入营地并暂停战斗预览。
  function openCamp() {
    if (context.started) {
      return;
    }
    $('menu').classList.add('hidden');
    $('camp-dialog').classList.remove('hidden');
    context.game.paused = true;
    renderCamp();
    $('camp-close').focus();
    input.clear();
  }
  // 保存整备并返回主菜单。
  function closeCamp() {
    saveCamp();
    $('camp-dialog').classList.add('hidden');
    $('menu').classList.remove('hidden');
    context.game.paused = false;
    context.setPreviewWeapon(context.selectedWeapon);
    refreshCollection();
    $('camp-open').focus();
    input.clear();
  }
  return { refreshCollection, saveCamp, renderCamp, openCamp, closeCamp };
}

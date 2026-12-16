// 全部档位与当前档位在同一个键中提交，失败时不切档、不清空旧数据。
import { TALENTS } from '../characters/characters-index.js';
import { defaultProfile, loadProfile } from './save-profile.js';

export const PROFILE_STORAGE_KEY = 'forestbound-collection-v1';
export const LEGACY_BACKUP_KEY = 'forestbound-collection-before-slots-v1';
export const SAVE_SLOTS_STORAGE_KEY = 'forestbound-save-slots-v1';
export const SAVE_SLOT_COUNT = 20;
export const PRESETS = {
  2: { name: '空白档', description: '全新旅程的初始存档' },
  3: { name: '全开调试档', description: '武器全开 · 人物天赋全满' },
};
const bindings = new WeakMap();
const clone = (value) => structuredClone(value);
const slotName = (id) => `存档 ${String(id).padStart(2, '0')}`;

export function createPresetProfile(id) {
  if (!PRESETS[id]) throw new Error('请选择默认存档。');
  const profile = defaultProfile();
  if (id === 3) {
    for (const collection of Object.values(profile.collection)) {
      for (const quality of Object.keys(collection)) collection[quality] = 100;
    }
    for (const character of Object.values(profile.characters)) {
      character.points = 999;
      character.talents = TALENTS.map((talent) => talent.id);
    }
    profile.loadout.quality = 'epic';
  }
  return profile;
}

function normalizedProfile(profile) {
  if (!profile || ![1, 2, 3].includes(profile.version)) {
    throw new Error('存档版本无法识别，原始数据已保留。');
  }
  if (
    profile.version === 1
      ? !Number.isFinite(profile.glaivePoints) || profile.glaivePoints < 0
      : !profile.collection || typeof profile.collection !== 'object'
  ) {
    throw new Error('存档内容无法读取，原始数据已保留。');
  }
  return loadProfile(JSON.stringify(profile));
}

function parse(raw) {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error('存档数据无法读取，原始数据已保留。');
  }
}

function commit(state, storage) {
  // setItem 为单键原子写入；兼容旧版的镜像写入不影响已提交的多档存档。
  const mirror = JSON.stringify(state.slots[state.activeId - 1].profile);
  state.legacyMirror = { before: storage.getItem(PROFILE_STORAGE_KEY), after: mirror };
  storage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(state));
  bindings.set(storage, state.activeId);
  try {
    storage.setItem(PROFILE_STORAGE_KEY, mirror);
  } catch {
    // 多档存档已成功保存；旧版兼容键仅作为镜像。
  }
  return clone(state);
}

export function readSaveSlots(storage = localStorage) {
  const raw = storage.getItem(SAVE_SLOTS_STORAGE_KEY);
  if (raw === null) {
    const legacy = storage.getItem(PROFILE_STORAGE_KEY);
    if (legacy !== null && storage.getItem(LEGACY_BACKUP_KEY) === null) {
      storage.setItem(LEGACY_BACKUP_KEY, legacy);
    }
    let profile = defaultProfile();
    if (legacy !== null) {
      try {
        profile = normalizedProfile(parse(legacy));
      } catch {
        // Keep an unreadable legacy payload untouched as a recovery copy.
      }
    }
    const slots = Array.from({ length: SAVE_SLOT_COUNT }, (_, index) => ({
      id: index + 1,
      name: slotName(index + 1),
      profile: index === 0 ? profile : null,
    }));
    // 首次迁移只写新键，保留旧单档的原始文本供恢复。
    const state = {
      version: 1,
      activeId: 1,
      slots,
      legacyMirror: { before: legacy, after: legacy },
    };
    storage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(state));
    bindings.set(storage, 1);
    return state;
  }
  const state = parse(raw);
  if (
    state?.version !== 1 ||
    !Number.isInteger(state.activeId) ||
    state.activeId < 1 ||
    state.activeId > SAVE_SLOT_COUNT ||
    PRESETS[state.activeId] ||
    !Array.isArray(state.slots) ||
    state.slots.length !== SAVE_SLOT_COUNT
  ) {
    throw new Error('存档列表无法识别，原始数据已保留。');
  }
  state.slots.forEach((slot, index) => {
    if (
      slot?.id !== index + 1 ||
      typeof slot.name !== 'string' ||
      (PRESETS[slot.id] && slot.profile !== null)
    ) {
      throw new Error('存档列表不完整，原始数据已保留。');
    }
    if (slot.profile !== null) slot.profile = normalizedProfile(slot.profile);
  });
  if (!state.slots[state.activeId - 1].profile) {
    throw new Error('当前存档无法读取，原始数据已保留。');
  }
  return state;
}

export function readActiveProfile(storage = localStorage) {
  const state = readSaveSlots(storage);
  const legacy = storage.getItem(PROFILE_STORAGE_KEY);
  if (
    legacy !== null &&
    legacy !== state.legacyMirror?.before &&
    legacy !== state.legacyMirror?.after
  ) {
    let migrated = null;
    try {
      migrated = normalizedProfile(parse(legacy));
    } catch {
      // Never replace a readable multi-slot save with an invalid compatibility key.
    }
    if (migrated) {
      state.slots[state.activeId - 1].profile = migrated;
      state.legacyMirror = { before: legacy, after: legacy };
      storage.setItem(SAVE_SLOTS_STORAGE_KEY, JSON.stringify(state));
    }
  }
  bindings.set(storage, state.activeId);
  return clone(state.slots[state.activeId - 1].profile);
}

function forWrite(storage) {
  const state = readSaveSlots(storage);
  if (bindings.has(storage) && bindings.get(storage) !== state.activeId) {
    throw new Error('其他页面已切换当前存档，请刷新后再操作。');
  }
  return state;
}

export function writeActiveProfile(profile, storage = localStorage) {
  const state = forWrite(storage);
  state.slots[state.activeId - 1].profile = normalizedProfile(profile);
  return commit(state, storage);
}

export function saveProfileToSlot(id, profile, storage = localStorage) {
  const state = forWrite(storage);
  const slot = state.slots.find((item) => item.id === id);
  if (!slot || PRESETS[id]) throw new Error('默认存档不能覆盖。');
  const snapshot = normalizedProfile(profile);
  state.slots[state.activeId - 1].profile = clone(snapshot);
  if (!slot.name) slot.name = slotName(id);
  slot.profile = snapshot;
  state.activeId = id;
  return commit(state, storage);
}

export function activateSaveSlot(id, currentProfile, storage = localStorage) {
  const state = forWrite(storage);
  const slot = state.slots.find((item) => item.id === id);
  if (!slot?.profile || PRESETS[id]) throw new Error('请选择已有的普通存档。');
  state.slots[state.activeId - 1].profile = normalizedProfile(currentProfile);
  state.activeId = id;
  return commit(state, storage);
}

export function copyPresetToSlot(presetId, currentProfile, storage = localStorage) {
  const state = forWrite(storage);
  const profile = createPresetProfile(presetId);
  const target = state.slots.find((slot) => !PRESETS[slot.id] && !slot.profile);
  if (!target) throw new Error('存档格已满，请先删除一个普通存档。');
  state.slots[state.activeId - 1].profile = normalizedProfile(currentProfile);
  target.profile = profile;
  state.activeId = target.id;
  return commit(state, storage);
}

export function deleteSaveSlot(id, storage = localStorage) {
  const state = forWrite(storage);
  const slot = state.slots.find((item) => item.id === id);
  if (!slot || PRESETS[id]) throw new Error('默认存档不能删除。');
  if (id === state.activeId) throw new Error('当前存档正在使用，请先切换到其他存档。');
  if (!slot.profile) throw new Error('该存档格已经是空槽。');
  slot.profile = null;
  slot.name = slotName(id);
  return commit(state, storage);
}

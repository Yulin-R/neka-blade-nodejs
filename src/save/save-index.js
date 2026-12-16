// 存档公共入口，兼容导出品质、收藏与天赋工具。
export { defaultProfile, loadProfile } from './save-profile.js';
export { QUALITIES } from '../weapons/weapon-qualities.js';
export * from '../weapons/weapon-collection.js';
export { learnTalent, resetTalents } from '../characters/shared/character-talent-purchases.js';
export { rounded } from '../core/core-math.js';
export {
  PRESETS,
  LEGACY_BACKUP_KEY,
  PROFILE_STORAGE_KEY,
  SAVE_SLOT_COUNT,
  SAVE_SLOTS_STORAGE_KEY,
  activateSaveSlot,
  copyPresetToSlot,
  createPresetProfile,
  deleteSaveSlot,
  readActiveProfile,
  readSaveSlots,
  saveProfileToSlot,
  writeActiveProfile,
} from './save-slots.js';

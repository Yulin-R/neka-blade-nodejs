// 旧调用入口继续读写当前使用的档位；浏览器存储异常由界面提示。
import { readActiveProfile, writeActiveProfile } from './save-slots.js';
export { PROFILE_STORAGE_KEY } from './save-slots.js';

/** 读取原始档案；数据校验与版本迁移由 loadProfile 负责。 */
export function readProfile(storage = localStorage) {
  return JSON.stringify(readActiveProfile(storage));
}

/** 写入档案，保留原有键名、JSON结构和同步写入时机。 */
export function writeProfile(profile, storage = localStorage) {
  return writeActiveProfile(profile, storage);
}

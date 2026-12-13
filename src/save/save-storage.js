// 浏览器存储边界。异常由调用方处理，以保留各界面的原有失败提示。
export const PROFILE_STORAGE_KEY = 'forestbound-collection-v1';

/** 读取原始档案；数据校验与版本迁移由 loadProfile 负责。 */
export function readProfile(storage = localStorage) {
  return storage.getItem(PROFILE_STORAGE_KEY);
}

/** 写入档案，保留原有键名、JSON结构和同步写入时机。 */
export function writeProfile(profile, storage = localStorage) {
  storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
}

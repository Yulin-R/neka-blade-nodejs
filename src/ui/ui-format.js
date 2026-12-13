/** 收藏进度统一保留两位有效小数，按中文区域格式显示。 */
export const amount = (value) =>
  Number(value.toFixed(2)).toLocaleString('zh-CN', { maximumFractionDigits: 2 });

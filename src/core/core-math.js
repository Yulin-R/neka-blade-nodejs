// 通用数学函数：区间限制、匀速接近和两位小数整理。
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const approach = (n, to, delta) =>
  n < to ? Math.min(to, n + delta) : Math.max(to, n - delta);
export const rounded = (n) => Math.round(n * 100) / 100;

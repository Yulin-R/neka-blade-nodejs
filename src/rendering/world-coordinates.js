// 将世界坐标换算画布像素：48像素/单位，纵向屏幕坐标反向。
export const S = 48,
  H = 768,
  SPRITE_SCALE = 3,
  SPRITE_PIXEL_TO_WORLD = SPRITE_SCALE / S,
  X = (x) => x * S,
  Y = (y) => H - y * S;

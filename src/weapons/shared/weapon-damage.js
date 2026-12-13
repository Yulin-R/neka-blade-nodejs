// 品质伤害统一先取整到0.01点，再扣血；界面与战斗共用，避免显示和结算分歧。
import { QUALITIES } from '../weapon-qualities.js';

export function damageForQuality(power, quality = 'common') {
  const scale = QUALITIES[quality]?.power || 1;
  return Math.round((power * scale + Number.EPSILON) * 100) / 100;
}

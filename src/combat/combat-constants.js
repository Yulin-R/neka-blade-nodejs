// 60Hz战斗常量与副本/武器等级差的普通敌人生命公式。
import { clamp } from '../core/core-math.js';
export const HZ = 60;
export const hitsForLevels = (d, w) => clamp(Math.ceil(1.2 ** (d - w)), 1, 3);

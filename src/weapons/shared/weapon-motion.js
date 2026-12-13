// 将武器ID映射到专属姿态参数，缺省使用巡行刀。
import { weaponMotion as blade } from '../blade/blade-pose.js';
import { weaponMotion as glaive } from '../glaive/glaive-pose.js';
import { weaponMotion as rapier } from '../rapier/rapier-pose.js';
import { weaponMotion as hammer } from '../hammer/hammer-pose.js';
import { weaponMotion as bow } from '../bow/bow-pose.js';
import { weaponMotion as staff } from '../staff/staff-pose.js';
const motions = { blade, glaive, rapier, hammer, bow, staff };
export const motionFor = (id) => motions[id] || motions.blade;

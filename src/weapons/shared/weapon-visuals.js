// 派发各武器模型绘制和挥光半径；不会替代真实攻击判定。
import { drawWeapon as drawblade, weaponVisual as bladeVisual } from '../blade/blade-visual.js';
import { drawWeapon as drawglaive, weaponVisual as glaiveVisual } from '../glaive/glaive-visual.js';
import { drawWeapon as drawbow, weaponVisual as bowVisual } from '../bow/bow-visual.js';
import { drawWeapon as drawstaff, weaponVisual as staffVisual } from '../staff/staff-visual.js';
import { drawWeapon as drawrapier, weaponVisual as rapierVisual } from '../rapier/rapier-visual.js';
import { drawWeapon as drawhammer, weaponVisual as hammerVisual } from '../hammer/hammer-visual.js';
const renderers = {
  blade: drawblade,
  glaive: drawglaive,
  bow: drawbow,
  staff: drawstaff,
  rapier: drawrapier,
  hammer: drawhammer,
};
export const WEAPON_VISUALS = {
  blade: bladeVisual,
  glaive: glaiveVisual,
  bow: bowVisual,
  staff: staffVisual,
  rapier: rapierVisual,
  hammer: hammerVisual,
};
export const drawWeapon = (c, p) => (renderers[p.weapon] || renderers.blade)(c, p);

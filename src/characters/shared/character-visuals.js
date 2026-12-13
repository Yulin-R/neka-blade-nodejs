// 按职业派发人物造型层；武器、动作与模拟仍由原有模块负责。
import {
  drawCharacterLayer as wanderer,
  characterVisual as wandererVisual,
} from '../wanderer/wanderer-visual.js';
import {
  drawCharacterLayer as warden,
  characterVisual as wardenVisual,
} from '../warden/warden-visual.js';
import {
  drawCharacterLayer as mystic,
  characterVisual as mysticVisual,
} from '../mystic/mystic-visual.js';
const layers = { wanderer, warden, mystic };
const visuals = { wanderer: wandererVisual, warden: wardenVisual, mystic: mysticVisual };
export const characterVisualFor = (character) => visuals[character] || visuals.wanderer;
export function drawCharacterLayer(c, p, layer, palette) {
  (layers[p.character] || layers.wanderer)(c, p, layer, palette);
}

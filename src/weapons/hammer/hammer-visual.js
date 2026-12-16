// 裂岩重锤：宽厚石棱、中央箍带与琥珀裂纹。
import { drawModelBoxes } from '../shared/weapon-model-tools.js';
import {
  HAMMER_MODEL_GRIP,
  HAMMER_MODEL_SCALE,
  HAMMER_HANDLE_BOXES,
  HAMMER_HEAD_BOXES,
} from './hammer-model.js';

export const weaponVisual = {
  rest: -1.05,
  twoHanded: true,
  lightRadius: 27,
  heavyRadius: 27,
};

export function drawWeapon(c, p) {
  drawModelBoxes(c, HAMMER_HANDLE_BOXES, HAMMER_MODEL_GRIP, HAMMER_MODEL_SCALE);
  drawModelBoxes(c, HAMMER_HEAD_BOXES, HAMMER_MODEL_GRIP, HAMMER_MODEL_SCALE);
}

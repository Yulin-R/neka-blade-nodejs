// Collision follows the exact model grip, pixel rounding and action pose used by drawHero.
import { convexHull } from '../../core/core-polygon.js';
import { SPRITE_PIXEL_TO_WORLD } from '../../rendering/world-coordinates.js';
import { hammerAttackPose } from './hammer-pose.js';
import { HAMMER_MODEL_GRIP, HAMMER_MODEL_SCALE, HAMMER_HEAD_OUTLINE } from './hammer-model.js';

const [gripX, gripY] = HAMMER_MODEL_GRIP;
export const HAMMER_HEAD_POLYGON = convexHull(
  HAMMER_HEAD_OUTLINE.flatMap(([x, y, w, h]) => {
    const left = Math.round((gripY - y - h) * HAMMER_MODEL_SCALE);
    const right = Math.round((gripY - y) * HAMMER_MODEL_SCALE);
    const top = Math.round((x - gripX) * HAMMER_MODEL_SCALE);
    const bottom = Math.round((x + w - gripX) * HAMMER_MODEL_SCALE);
    return [
      { x: left, y: top },
      { x: right, y: top },
      { x: right, y: bottom },
      { x: left, y: bottom },
    ];
  }),
);

export function hammerHeadPolygon(actor, move, action, frame = action.t) {
  const pose = hammerAttackPose(action, move, frame);
  const dir = action.dir >= 0 ? 1 : -1;
  const cw = Math.cos(pose.sword),
    sw = Math.sin(pose.sword);
  const cb = Math.cos(pose.lean),
    sb = Math.sin(pose.lean);
  return HAMMER_HEAD_POLYGON.map(({ x, y }) => {
    const handX = pose.handX + cw * x - sw * y;
    const handY = pose.handY + sw * x + cw * y;
    return {
      x: actor.x + dir * (pose.bodyX + cb * handX - sb * handY) * SPRITE_PIXEL_TO_WORLD,
      y: actor.y - (pose.bodyY + sb * handX + cb * handY) * SPRITE_PIXEL_TO_WORLD,
    };
  });
}

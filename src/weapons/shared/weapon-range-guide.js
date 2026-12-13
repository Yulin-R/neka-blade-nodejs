// 按当前弹速×寿命/60计算辅助线终点，参数改动后自动伸缩。
import { WEAPONS, movesFor } from '../weapon-registry.js';
import { shotAim, shotSpreads } from './weapon-aim.js';
// 依据当前动作弹体寿命给出理论消失位置。
export function shotGuide(p) {
  if (!WEAPONS[p.weapon]?.ranged) {
    return null;
  }
  const moves = movesFor(p.weapon);
  const kind = moves[p.action?.kind]?.projectile
    ? p.action.kind
    : p.grounded === false
      ? 'air'
      : 'light1';
  const move = moves[kind];
  const aim = shotAim(p);
  const angle = Math.atan2(aim.dy, aim.dx);
  const distance = (move.speed * (move.life ?? 120)) / 60;
  return {
    kind,
    distance,
    rays: shotSpreads(move).map((spread) => {
      const dx = Math.cos(angle + spread);
      const dy = Math.sin(angle + spread);
      return {
        x: aim.x,
        y: aim.y,
        dx,
        dy,
        endX: aim.x + dx * distance,
        endY: aim.y + dy * distance,
      };
    }),
  };
}

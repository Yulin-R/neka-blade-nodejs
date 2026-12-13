// 注册普通敌人和两位首领，提供按最终首领标记选择配置的入口。
import { enemyData as chaser } from './normal/chaser/chaser-data.js';
import { enemyAI as chaserAI } from './normal/chaser/chaser-ai.js';
import { enemyData as archer } from './normal/archer/archer-data.js';
import { enemyAI as archerAI } from './normal/archer/archer-ai.js';
import { enemyData as shield } from './normal/shield/shield-data.js';
import { enemyAI as shieldAI } from './normal/shield/shield-ai.js';
import { enemyData as lancer } from './normal/lancer/lancer-data.js';
import { enemyAI as lancerAI } from './normal/lancer/lancer-ai.js';
import { enemyData as boar } from './normal/boar/boar-data.js';
import { enemyAI as boarAI } from './normal/boar/boar-ai.js';
import { enemyData as shaman } from './normal/shaman/shaman-data.js';
import { enemyAI as shamanAI } from './normal/shaman/shaman-ai.js';
import { bossData as steleGuardianData } from './bosses/stele-guardian/stele-guardian-data.js';
import {
  attacks as steleGuardianAttacks,
  updateBoss as updateSteleGuardian,
} from './bosses/stele-guardian/stele-guardian-ai.js';
import { bossData as ancientTreeData } from './bosses/ancient-tree/ancient-tree-data.js';
import {
  attacks as ancientTreeAttacks,
  updateBoss as updateAncientTree,
} from './bosses/ancient-tree/ancient-tree-ai.js';
export const ENEMY = {
  chaser,
  archer,
  shield,
  lancer,
  boar,
  shaman,
  boss: {
    name: '遗迹首领',
    // 基础移动或弹体速度（单位/秒）
    speed: 2.4,
    // 开始感知玩家的距离
    alert: 32,
    // 前方判定距离（世界单位）
    range: 3.5,
    // 起手/首次生效帧
    start: 48,
    // 近战有效帧数；远程另按发射时点处理
    active: 6,
    // 完整动作总帧数
    end: 90,
    // 普通受击失衡帧数
    stun: 0,
  },
};
export const NORMAL_ENEMIES = {
  chaser: { data: chaser, ai: chaserAI },
  archer: { data: archer, ai: archerAI },
  shield: { data: shield, ai: shieldAI },
  lancer: { data: lancer, ai: lancerAI },
  boar: { data: boar, ai: boarAI },
  shaman: { data: shaman, ai: shamanAI },
};
export const BOSSES = {
  steleGuardian: {
    data: steleGuardianData,
    attacks: steleGuardianAttacks,
    updateBoss: updateSteleGuardian,
  },
  ancientTree: {
    data: ancientTreeData,
    attacks: ancientTreeAttacks,
    updateBoss: updateAncientTree,
  },
};
export const bossFor = (b) => (b.final ? BOSSES.ancientTree : BOSSES.steleGuardian);
export const BOSS_MOVES = { ...steleGuardianAttacks, ...ancientTreeAttacks };
export const isRanged = (e) => e.kind === 'archer' || !!ENEMY[e.kind]?.ranged;

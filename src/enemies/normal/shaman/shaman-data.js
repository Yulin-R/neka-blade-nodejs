// 孢灯术士的身份和基础属性；攻击数据通过对应attacks文件组合。
import { attacks } from './shaman-attacks.js';
export const enemyData = {
  ...{
    name: '孢灯术士',
    ranged: true,
    // 基础移动或弹体速度（单位/秒）
    speed: 0,
    // 开始感知玩家的距离
    alert: 28,
    // 普通受击失衡帧数
    stun: 24,
  },
  ...attacks,
};

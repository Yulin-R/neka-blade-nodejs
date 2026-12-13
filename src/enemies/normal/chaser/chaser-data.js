// 追击者的身份和基础属性；攻击数据通过对应attacks文件组合。
import { attacks } from './chaser-attacks.js';
export const enemyData = {
  ...{
    name: '追击者',
    // 基础移动或弹体速度（单位/秒）
    speed: 3.5,
    // 开始感知玩家的距离
    alert: 8,
    // 进入攻击候选的水平距离
    distance: 1.6,
    // 普通受击失衡帧数
    stun: 12,
  },
  ...attacks,
};

// 苔甲兽的身份和基础属性；攻击数据通过对应attacks文件组合。
import { attacks } from './boar-attacks.js';
export const enemyData = {
  ...{
    name: '苔甲兽',
    // 基础移动或弹体速度（单位/秒）
    speed: 2.5,
    // 开始感知玩家的距离
    alert: 10,
    // 进入攻击候选的水平距离
    distance: 5.5,
    // 普通受击失衡帧数
    stun: 30,
  },
  ...attacks,
};

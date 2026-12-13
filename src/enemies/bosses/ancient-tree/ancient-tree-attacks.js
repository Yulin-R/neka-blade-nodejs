// 古树王庭的攻击时序、距离、锁定和弹体参数，时间单位为60Hz逻辑帧。
export const attacks = {
  rush: {
    kind: 'rush',
    name: '根须突进',
    // 起手/首次生效帧
    start: 42,
    // 近战有效帧数；远程另按发射时点处理
    active: 16,
    // 完整动作总帧数
    end: 98,
    // 前方判定距离（世界单位）
    range: 2.5,
    // 首领锁定方向或落点的动作帧
    lock: 26,
  },
  sigil: {
    kind: 'sigil',
    name: '共鸣符箭',
    // 起手/首次生效帧
    start: 54,
    // 近战有效帧数；远程另按发射时点处理
    active: 1,
    // 完整动作总帧数
    end: 108,
    // 前方判定距离（世界单位）
    range: 0,
    // 首领锁定方向或落点的动作帧
    lock: 36,
  },
  cleave: {
    kind: 'cleave',
    name: '碑刃下劈',
    // 起手/首次生效帧
    start: 48,
    // 近战有效帧数；远程另按发射时点处理
    active: 6,
    // 完整动作总帧数
    end: 96,
    // 前方判定距离（世界单位）
    range: 3.5,
    // 首领锁定方向或落点的动作帧
    lock: 30,
  },
  doom: {
    kind: 'doom',
    name: '致命落雷',
    // 起手/首次生效帧
    start: 90,
    // 近战有效帧数；远程另按发射时点处理
    active: 6,
    // 完整动作总帧数
    end: 144,
    // 前方判定距离（世界单位）
    range: 0,
    // 首领锁定方向或落点的动作帧
    lock: 42,
  },
};
export const attackCycle = ['rush', 'sigil', 'cleave', 'doom'];

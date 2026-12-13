// 各武器共享的招架、闪避与受击基础动作；可由专属动作覆盖。
export const COMMON_MOVES = {
  parry: {
    // 起手/首次生效帧
    start: 1,
    // 近战有效帧数；远程另按发射时点处理
    active: 7,
    // 完整动作总帧数
    end: 24,
    // 作用半径（世界单位）
    radius: 1.5,
  },
  dodge: {
    // 完整动作总帧数
    end: 18,
  },
  hurt: {
    // 完整动作总帧数
    end: 15,
  },
};

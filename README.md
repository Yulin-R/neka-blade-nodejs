# 林境远征 · 六层遗迹 Demo

本地项目目录：neka-blade-0.6_nodejs。2026-12-13完成按功能分类重构，六把武器、三名角色、六种普通怪物与两位首领均有独立目录。

## 启动

需要Node.js。在项目根目录运行：

```powershell
npm start
```

浏览器访问 http://127.0.0.1:4173 ，或双击根目录“启动试玩.cmd”。游戏运行无第三方依赖；测试依赖通过npm ci安装。浏览器自动测试需系统Chrome。

## 查找文件

- [项目结构与扩展方法](docs/项目结构说明.md)
- [版本资料入口](assets/资料索引.md)
- [六把武器汇总](assets/versions/0.6/weapons/武器总览.md)
- [人物与技能汇总](assets/versions/0.6/characters/人物总览.md)
- [普通怪物与首领汇总](assets/versions/0.6/enemies/怪物总览.md)
- [操作、玩法与重构前说明](docs/history/0.6/重构前项目说明.md)
- [本次重构记录](docs/重构记录（0.6）.md)

主入口是[src/game/game-entry.js](src/game/game-entry.js)，网页入口仍是[index.html](index.html)。注册入口使用weapons-index.js、characters-index.js、enemies-index.js等功能名称。

## 验证

```powershell
npm run check:structure
npm test
# 先在另一个窗口运行npm start
npm run test:browser
```

专项测试随功能目录保存，跨模块测试在tests/integration；测试图片与报告输出到被忽略的evidence目录。

## 代码阅读与格式

源码、测试和工具脚本统一使用两空格缩进；条件和循环使用花括号，局部变量分开声明。
修改后可运行 `npm run format` 整理格式，运行 `npm run format:check` 检查格式。
格式工具为开发依赖，游戏运行依然无需第三方库。

入口负责组装当前状态和事件；各UI模块直接导入静态配置，仅接收所需的实时状态和具名回调。
战斗方法组在 `combat-controller.js` 末尾按职责安装，浏览器存储统一通过 `save-storage.js`。
本次调整及验证范围见[可读性重构记录](docs/可读性重构记录.md)。

## 人物技能更新

E / RB已禁用；营地选择一个F / RT主动技能及一项被动。浪客5项主动、林卫3项、星术师3项，被动各二选一。全部游戏源码已补中文功能段注释。[更新与存档兼容说明](assets/versions/0.6/characters/人物技能更新说明.md)。

## 兼容与调试

目录重构保持了原玩法；其后本次人物技能更新已按上述说明实装，武器伤害已按当前武器数据表实装，普通敌人与未暴露核心的首领共用招式伤害。package与导出报告继续保持0.5.1，浏览器存档键仍为forestbound-collection-v1。既有收藏、品质和营地配置继续可用。

当前开发调试默认配置在[src/core/core-debug.js](src/core/core-debug.js)。普通体验用 http://127.0.0.1:4173/?debug=0 。操作指南可在游戏中按Tab查看。

## 人物与武器实时预览

启动项目后打开 [模型总览](http://127.0.0.1:4173/src/preview/index.html)。也可分别查看 [武器总览](http://127.0.0.1:4173/src/weapons/preview.html) 和 [人物总览](http://127.0.0.1:4173/src/characters/preview.html)。

六把武器和三个人物各自目录中的 `preview.html` 直接引用同目录模型源文件，使用游戏现有的Canvas绘制与动作姿态。可查看配装、左右朝向、逐帧动作、整数倍率、网格和背景。页面监测所引用的本地源码及其依赖，保存修改后约两秒重新加载，保留当前查看设置；不会读写游戏存档。

双击HTML会提示对应的本地地址；请先运行 `npm start`。无需导出图片或运行构建。详见 [模型预览说明](docs/模型预览说明.md)。

## 武器实际伤害

六把武器各攻击的power已进入战斗结算；主菜单按所选品质显示实际轻击和重击伤害。详见[实际伤害与完整参数](assets/versions/0.6/weapons/武器数据汇总（0.6版）.md)。品质后伤害先四舍五入到0.01点再扣血；模型、动作时序和攻击范围未变。

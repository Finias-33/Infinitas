# 维护指南

- 使用 Node.js 24 和 npm，依赖变更同步 package-lock.json。不要提交 dist、node_modules、本地存档、访问令牌或临时调试文件。
- 修改前阅读 GAME_DESIGN.md、DEVELOPMENT.md。使用独立分支，通过 PR 进入 main。保持中文 UI 和 UTF-8。
- src/config.ts 管理数值表和波次。src/map.ts 管理地图、车道转换和碰撞。塔位序号和兵种、建筑、科技、奖励的数组序号会进入存档，调整顺序需迁移或更换存档键。
- src/build.ts 负责设施交易与科技，src/game.ts 负责固定步模拟，src/pool.ts 提供实体回收。保持这部分不引用 DOM、Three.js 或音频，避免让粒子开销影响战斗结果。
- src/scene.ts、src/models.ts 管理 Three.js 场景与模型，src/main.ts 处理输入、UI 和游戏时钟，src/audio.ts、src/storage.ts 封装浏览器服务。修改页面时检查键盘快捷键和菜单自动暂停。
- 运行 npm test 和 npm run build。改平衡时运行 npm run sim -- 1 并比较多个种子，修改 UI 后运行 npm run browser。格式化使用 npx prettier --write src tests。
- 新机制补充测试与变更记录。Pages 发布依赖仓库设置，不要把构建成功当作上线成功。

# Tasks

- [x] Task 1: 配置云环境与全局入口
  - [x] SubTask 1.1: 在 `miniprogram/app.js` 中填入 `env: 'cloud1-d3gtt6bw9ebef9fdb'`
  - [x] SubTask 1.2: 更新 `miniprogram/app.json`，注册 4 个新页面与 TabBar（任务、统计）
  - [x] SubTask 1.3: 创建 4 个页面的空目录与基础 `json` 文件
  - [x] SubTask 1.4: 创建 3 个自定义组件的空目录与基础 `json` 文件

- [ ] Task 2: 初始化云数据库（需在微信开发者工具云开发控制台手动操作）
  - [ ] SubTask 2.1: 创建集合 `tasks`
  - [ ] SubTask 2.2: 创建集合 `checkins`
  - [ ] SubTask 2.3: 将两个集合权限设置为「仅创建者可读写」
  - [ ] SubTask 2.4: 创建索引（`openid_idx`, `createTime_idx`, `taskId_idx`, `openid_date_idx`, `taskId_date_idx`）

- [x] Task 3: 开发云函数 `studyCheckin`
  - [x] SubTask 3.1: 创建 `cloudfunctions/studyCheckin/` 目录结构
  - [x] SubTask 3.2: 实现 `createTask` 路由
  - [x] SubTask 3.3: 实现 `updateTask` 路由
  - [x] SubTask 3.4: 实现 `deleteTask` 路由（级联删除关联 `checkins`）
  - [x] SubTask 3.5: 实现 `getTaskList` 路由
  - [x] SubTask 3.6: 实现 `doCheckin` 路由（先查后插，防重复打卡）
  - [x] SubTask 3.7: 实现 `getCheckinList` 路由
  - [x] SubTask 3.8: 实现 `getStats` 路由
  - [ ] SubTask 3.9: 在微信开发者工具中右键部署云函数「上传并部署：云端安装依赖」

- [x] Task 4: 开发自定义组件
  - [x] SubTask 4.1: 实现 `components/calendar/index`
  - [x] SubTask 4.2: 实现 `components/taskCard/index`
  - [x] SubTask 4.3: 实现 `components/emptyState/index`

- [x] Task 5: 开发前端页面
  - [x] SubTask 5.1: 实现 `pages/index/index` 任务列表页
  - [x] SubTask 5.2: 实现 `pages/taskForm/index` 任务表单页
  - [x] SubTask 5.3: 实现 `pages/checkin/index` 打卡详情页
  - [x] SubTask 5.4: 实现 `pages/stats/index` 统计页

- [x] Task 6: 联调测试与进度更新
  - [x] SubTask 6.1: 修复云函数与前端日期格式不一致问题（YYYY-M-D → YYYY-MM-DD）
  - [x] SubTask 6.2: 修复 index 页面 taskCard tap 事件缺失
  - [x] SubTask 6.3: 更新 checklist.md、tasks.md、progress.md

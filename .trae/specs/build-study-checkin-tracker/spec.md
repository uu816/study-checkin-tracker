# 学习打卡记录小程序 Spec

## Why
用户需要完成方向一「实用工具」任务，开发一款基于微信小程序云开发的学习打卡记录工具。数据必须持久化到云端，换设备登录不丢失，并具备明确的输入→处理→输出流程、至少2个功能页面和完整的增删改查操作。

## What Changes
- 配置云开发环境 ID (`cloud1-d3gtt6bw9ebef9fdb`) 到 `miniprogram/app.js`
- 新增 `app.json` 页面路由与 TabBar 配置
- 新建云数据库集合 `tasks` 与 `checkins`，配置权限与索引
- 新建云函数 `cloudfunctions/studyCheckin/`，提供任务与打卡的增删改查及统计接口
- 开发 4 个小程序页面：任务列表页、任务表单页、打卡详情页、统计页
- 开发 3 个自定义组件：日历组件、任务卡片组件、空状态组件
- 保留原有模板云函数 `quickstartFunctions` 不动

## Impact
- Affected specs: 微信小程序原生开发规范、云开发数据库权限模型、云函数单函数多路由模式
- Affected code: `miniprogram/app.js`, `miniprogram/app.json`, `miniprogram/pages/*`, `miniprogram/components/*`, `cloudfunctions/studyCheckin/*`

## ADDED Requirements

### Requirement: 云环境与数据库初始化
The system SHALL configure the WeChat cloud development environment with ID `cloud1-d3gtt6bw9ebef9fdb`.

#### Scenario: 环境就绪
- **WHEN** 小程序启动
- **THEN** `wx.cloud.init` 使用指定 env 成功初始化，且 `traceUser: true`

### Requirement: 数据库集合与权限
The system SHALL create two collections `tasks` and `checkins` with "creator-only read/write" permission.

#### Scenario: 数据隔离
- **WHEN** 用户 A 创建任务或打卡
- **THEN** 用户 B 无法通过任何小程序端或云函数查询到用户 A 的数据

#### Scenario: 索引性能
- **WHEN** 查询用户任务列表或某任务打卡记录
- **THEN** 查询响应时间应小于 500ms（借助已建索引）

### Requirement: 云函数接口规范
The system SHALL provide a single cloud function `studyCheckin` exposing the following typed operations.

#### Scenario: 任务增删改查
- **WHEN** 调用 `type=createTask` 并传入 `{title, icon?, color?, targetDays?, remindTime?}`
- **THEN** 在 `tasks` 集合插入记录并返回 `{success, data: {_id}}`
- **WHEN** 调用 `type=updateTask` 并传入 `{_id, ...fields}`
- **THEN** 更新对应记录并返回 `{success}`
- **WHEN** 调用 `type=deleteTask` 并传入 `{_id}`
- **THEN** 删除该任务，并级联删除 `checkins` 中所有 `taskId` 等于该 `_id` 的记录
- **WHEN** 调用 `type=getTaskList`
- **THEN** 返回当前用户全部任务，按 `createTime` 降序

#### Scenario: 打卡与防重
- **WHEN** 调用 `type=doCheckin` 并传入 `{taskId, note?}`
- **THEN** 云函数先查询该用户当天是否已有该任务的打卡记录
- **IF** 已存在
- **THEN** 返回 `{success: false, msg: '今日已打卡'}`
- **ELSE** 插入打卡记录并返回 `{success: true, data: {_id, checkinDate}}`

#### Scenario: 统计查询
- **WHEN** 调用 `type=getStats`
- **THEN** 返回当前用户的总任务数、累计打卡次数、最长连续打卡天数

### Requirement: 任务列表页
The system SHALL provide a page `pages/index/index` that lists all user tasks.

#### Scenario: 展示与导航
- **WHEN** 用户进入首页
- **THEN** 页面从云函数拉取任务列表并渲染
- **WHEN** 用户点击「+」
- **THEN** 跳转到 `pages/taskForm/index?mode=create`
- **WHEN** 用户点击任务卡片
- **THEN** 跳转到 `pages/checkin/index?taskId={id}`
- **WHEN** 用户左滑任务卡片并点击删除
- **THEN** 弹出 `wx.showModal` 确认后调用 `deleteTask`

### Requirement: 任务表单页
The system SHALL provide a reusable page `pages/taskForm/index` for creating and editing tasks.

#### Scenario: 新建与编辑
- **WHEN** 页面参数 `mode=create`
- **THEN** 显示空表单，提交调用 `createTask`
- **WHEN** 页面参数 `mode=edit&taskId={id}`
- **THEN** 预填充现有任务数据，提交调用 `updateTask`

### Requirement: 打卡详情页
The system SHALL provide a page `pages/checkin/index` showing a calendar and check-in button for a specific task.

#### Scenario: 日历与打卡
- **WHEN** 用户进入页面并传入 `taskId`
- **THEN** 页面展示任务信息、当月日历、已打卡日期高亮、连续打卡天数
- **WHEN** 用户点击「今日打卡」
- **THEN** 调用 `doCheckin`，成功后刷新日历与连续天数
- **WHEN** 今日已打卡
- **THEN** 打卡按钮置灰并显示「今日已打卡」

### Requirement: 统计页
The system SHALL provide a page `pages/stats/index` showing aggregated check-in statistics.

#### Scenario: 数据可视化
- **WHEN** 用户进入统计页
- **THEN** 页面展示总任务数、累计打卡次数、近7日每日打卡次数（CSS 柱状图或简易图表）

### Requirement: 自定义组件
The system SHALL provide reusable components.

#### Scenario: 组件行为
- **calendar** 组件接收 `checkinDates` 数组，渲染7列网格日历，已打卡日期高亮
- **taskCard** 组件展示任务名称、目标天数进度条、最近打卡时间
- **emptyState** 组件在无任务时展示引导文案与图标

## MODIFIED Requirements
- 无现有功能需要修改；新功能全部为增量开发。

## REMOVED Requirements
- 无现有功能需要移除。

# 研究发现与技术选型

## 1. 现有模板分析

已阅读项目全部模板代码，结论如下：

- **框架**：标准微信小程序 + 云开发（非 Taro/UniApp），使用原生 WXML/WXSS/JS。
- **云函数模式**：单函数多路由（`switch(event.type)`），模板中 `quickstartFunctions` 即采用此模式。
- **样式规范**：模板使用 `rpx` 作为响应式单位，字体使用 `PingFang SC`，背景色 `#F6F6F6`。
- **云环境初始化**：`app.js` 中通过 `wx.cloud.init({ env, traceUser: true })` 完成，当前模板 `env` 为空字符串，必须填入用户提供的 `cloud1-d3gtt6bw9ebef9fdb`。

## 2. 数据库选型

- 使用微信云开发文档型数据库（MongoDB 兼容）。
- 不需要额外引入 ORM，直接使用 `wx-server-sdk` 的 `db.collection()` API。
- 权限模式选择「仅创建者可读写」是最简单且安全的方案，无需自建鉴权中间件。

## 3. 前端组件策略

- **日历组件**：微信小程序无原生日历组件，建议自研 `components/calendar`。利用 7 列网格（flex）渲染，通过 `checkinDates` prop 控制高亮。
- **图表**：统计页若需折线图/柱状图，可引入 `echarts-for-weixin`（`ec-canvas`），但会增加包体积。若追求极简，可用 CSS 绘制柱状图。
- **图标**：复用模板已有的 `images/icons/` 目录结构，新增学习相关图标（如 book、clock、check 等）。

## 4. 潜在风险与应对

| 风险 | 应对方案 |
|------|---------|
| 同一天重复打卡 | 云函数 `doCheckin` 先查后插，日期统一存储为当天 00:00:00 |
| 删除任务后残留打卡记录 | 云函数 `deleteTask` 级联删除 `checkins` 中 `taskId` 匹配记录 |
| 换设备数据不同步 | 全部数据存放云数据库，不使用 `wx.setStorageSync` 做持久化 |
| 索引未建导致查询慢 | 按设计方案 3.3 节在云控制台手动创建索引 |

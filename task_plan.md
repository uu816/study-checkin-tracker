# 学习打卡记录小程序 — 设计方案

> 本项目基于微信小程序云开发，方向一「实用工具」—— 学习打卡记录。
> 利用 Trae Spec 功能与智能体协同完成。

---

## 1. 项目概述

### 1.1 目标
开发一款个人学习打卡工具，支持创建学习任务、每日打卡、查看打卡统计与历史记录。数据存储于微信云数据库，换设备登录数据不丢失。

### 1.2 核心机制（对齐方向一要求）
- **输入 → 处理 → 输出**：用户录入任务/打卡 → 云函数处理 → 数据库持久化 → 前端展示统计结果
- **云数据库存储**：所有用户数据（任务、打卡记录）存放于云数据库，按 `openid` 隔离
- **至少 2 个功能页面**：任务列表页 + 打卡详情/统计页（共 4 个页面）
- **基本增删改查**：支持任务的增删改查、打卡记录的增查

### 1.3 云环境 ID
```
cloud1-d3gtt6bw9ebef9fdb
```
**配置位置**：`miniprogram/app.js` 中 `env` 字段必须填入此值。

---

## 2. 页面结构设计

| 页面路径 | 功能说明 | 是否必须 |
|---------|---------|---------|
| `pages/index/index` | 首页/任务列表页：展示所有学习任务，支持新增、编辑、删除任务，点击任务进入打卡 | 是 |
| `pages/checkin/index` | 打卡详情页：展示某任务的打卡日历、今日打卡按钮、连续打卡天数、历史记录 | 是 |
| `pages/stats/index` | 统计页：总打卡天数、各任务打卡分布、近7日打卡趋势 | 否（建议做，增强实用性） |
| `pages/taskForm/index` | 任务表单页：新建/编辑任务表单（可复用同一页面） | 是 |

**导航方式**：
- 底部 TabBar 设置「任务」「统计」两个入口
- 任务列表 → 点击任务卡片 → 打卡详情页
- 任务列表 → 点击「+」→ 任务表单页

---

## 3. 数据库设计

### 3.1 集合清单

#### 集合 A：`tasks`（学习任务表）

| 字段名 | 类型 | 必填 | 说明 |
|-------|------|------|------|
| `_id` | string | 系统 | 云数据库自动生成的唯一标识 |
| `_openid` | string | 系统 | 用户 OpenID，自动注入，用于数据隔离 |
| `title` | string | 是 | 任务名称，如「背单词」「阅读」 |
| `icon` | string | 否 | 任务图标，使用 emoji 或图标名称存储 |
| `color` | string | 否 | 主题色，如 `#07c160`，用于 UI 区分 |
| `targetDays` | number | 否 | 目标打卡天数，默认 21 |
| `remindTime` | string | 否 | 提醒时间，格式 `HH:mm` |
| `createTime` | Date | 是 | 创建时间 |
| `updateTime` | Date | 是 | 更新时间 |

#### 集合 B：`checkins`（打卡记录表）

| 字段名 | 类型 | 必填 | 说明 |
|-------|------|------|------|
| `_id` | string | 系统 | 云数据库自动生成的唯一标识 |
| `_openid` | string | 系统 | 用户 OpenID，自动注入 |
| `taskId` | string | 是 | 关联的任务 ID（`tasks._id`） |
| `checkinDate` | Date | 是 | 打卡日期，统一存储为当天 00:00:00 |
| `note` | string | 否 | 打卡备注，如「读了30页」 |
| `createTime` | Date | 是 | 实际打卡时间 |

### 3.2 集合权限配置

**重要**：在微信开发者工具 → 云开发控制台 → 数据库 → 集合设置中配置。

| 集合 | 权限模式 | 说明 |
|------|---------|------|
| `tasks` | **仅创建者可读写** | 用户只能读写自己创建的任务，`_openid` 自动匹配 |
| `checkins` | **仅创建者可读写** | 用户只能读写自己的打卡记录，`_openid` 自动匹配 |

> 权限说明：选择「仅创建者可读写」后，小程序端直接调用 `db.collection('tasks').where({ _openid: '{openid}' })` 即可安全查询，无需在云函数中显式鉴权。

### 3.3 索引配置

**索引可提升查询性能，必须在云开发控制台手动创建。**

#### `tasks` 集合索引

| 索引名称 | 索引字段 | 排序 | 唯一 | 说明 |
|---------|---------|------|------|------|
| `openid_idx` | `_openid` | 升序(asc) | 否 | 按用户筛选任务 |
| `createTime_idx` | `createTime` | 降序(desc) | 否 | 按创建时间倒序展示 |

#### `checkins` 集合索引

| 索引名称 | 索引字段 | 排序 | 唯一 | 说明 |
|---------|---------|------|------|------|
| `taskId_idx` | `taskId` | 升序(asc) | 否 | 按任务 ID 查询打卡记录 |
| `openid_date_idx` | `_openid` + `checkinDate` | 升序 + 降序 | 否 | 复合索引：查询用户某日期范围打卡 |
| `taskId_date_idx` | `taskId` + `checkinDate` | 升序 + 降序 | 否 | 复合索引：查询某任务某日期范围打卡 |

> **唯一索引建议**：`checkins` 集合可考虑在 `taskId` + `checkinDate`（截断到天）上建立唯一索引，防止同一天重复打卡。但由于云数据库不支持函数索引，建议在云函数中通过先查询后插入的逻辑实现防重。

---

## 4. 云函数设计

### 4.1 云函数清单

所有云函数存放于 `cloudfunctions/` 目录下，建议按功能拆分。

#### 云函数 A：`studyCheckin`（主业务云函数）

**作用**：封装核心业务逻辑，处理需要原子性或复杂查询的操作。

**入口文件**：`cloudfunctions/studyCheckin/index.js`

**接口清单**：

| `type` 参数 | 功能 | 入参 | 出参 |
|------------|------|------|------|
| `createTask` | 创建任务 | `{ title, icon?, color?, targetDays?, remindTime? }` | `{ success, data: { _id } }` |
| `updateTask` | 更新任务 | `{ _id, title, icon?, color?, targetDays?, remindTime? }` | `{ success }` |
| `deleteTask` | 删除任务及关联打卡记录 | `{ _id }` | `{ success }` |
| `getTaskList` | 获取用户任务列表 | `{ page?, pageSize? }` | `{ success, data: [] }` |
| `doCheckin` | 今日打卡 | `{ taskId, note? }` | `{ success, data: { _id, checkinDate } }` |
| `getCheckinList` | 获取某任务打卡记录 | `{ taskId, startDate?, endDate? }` | `{ success, data: [] }` |
| `getStats` | 获取用户统计概览 | `{}` | `{ success, data: { totalTasks, totalCheckins, streakDays } }` |

**特殊逻辑说明**：
- `doCheckin` 必须实现**幂等与防重**：先查询该用户当天是否已有该任务的打卡记录，若有则返回「今日已打卡」，若无则插入新记录。
- `deleteTask` 必须级联删除 `checkins` 中 `taskId` 匹配的所有记录，保持数据一致性。

#### 云函数 B：`quickstartFunctions`（保留原有）

**作用**：可保留原模板云函数作为系统辅助，或在其基础上扩展。建议保持独立，不混合业务逻辑。

### 4.2 云函数部署指引

1. 在微信开发者工具中，右键 `cloudfunctions/studyCheckin` → 「创建并部署：云端安装依赖」
2. 确保 `package.json` 包含依赖：`wx-server-sdk`
3. 部署后，在「云开发控制台」→「云函数」中确认 `studyCheckin` 已上线

---

## 5. 前端架构设计

### 5.1 全局配置

#### `miniprogram/app.js`
```javascript
App({
  onLaunch() {
    this.globalData = {
      env: 'cloud1-d3gtt6bw9ebef9fdb',
    };
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力');
    } else {
      wx.cloud.init({
        env: this.globalData.env,
        traceUser: true,
      });
    }
  },
});
```

#### `miniprogram/app.json`
```json
{
  "pages": [
    "pages/index/index",
    "pages/taskForm/index",
    "pages/checkin/index",
    "pages/stats/index"
  ],
  "tabBar": {
    "color": '#999999',
    "selectedColor": '#07c160',
    "backgroundColor": '#ffffff',
    "borderStyle": 'black',
    "list": [
      { "pagePath": 'pages/index/index', "text": '任务', "iconPath": '...', "selectedIconPath": '...' },
      { "pagePath": 'pages/stats/index', "text": '统计', "iconPath": '...', "selectedIconPath": '...' }
    ]
  },
  "window": {
    "backgroundColor": '#F6F6F6',
    "backgroundTextStyle": 'light',
    "navigationBarBackgroundColor": '#07c160',
    "navigationBarTitleText": '学习打卡',
    "navigationBarTextStyle": 'white'
  },
  "style": 'v2',
  "lazyCodeLoading": 'requiredComponents'
}
```

### 5.2 页面逻辑概要

#### `pages/index/index`（任务列表页）
- **onLoad**：调用 `studyCheckin` 云函数 `getTaskList` 拉取任务列表
- **交互**：
  - 点击「+」按钮 → `wx.navigateTo` 到 `taskForm`
  - 左滑任务卡片 → 显示「编辑」「删除」操作
  - 点击任务卡片 → `wx.navigateTo` 到 `checkin` 并携带 `taskId`
- **数据管理**：列表使用 `wx:for` 渲染，空状态展示引导文案

#### `pages/taskForm/index`（任务表单页）
- **模式识别**：通过 `onLoad` 参数判断 `mode=create` 或 `mode=edit`
- **表单字段**：任务名称（input）、图标选择（picker/icon列表）、目标天数（slider/input）、提醒时间（picker）
- **提交**：调用 `studyCheckin` 的 `createTask` 或 `updateTask`

#### `pages/checkin/index`（打卡详情页）
- **onLoad**：接收 `taskId`，并行调用：
  1. `getTaskList` 或本地缓存获取任务详情
  2. `getCheckinList` 获取该任务全部打卡记录
- **日历展示**：使用自定义组件或 view 网格渲染当月日历，已打卡日期高亮显示
- **今日打卡按钮**：点击调用 `doCheckin`，成功后刷新日历与连续天数计算
- **连续天数算法**：从昨天开始倒序遍历，检查是否存在打卡记录，直到断档为止

#### `pages/stats/index`（统计页）
- **数据获取**：调用 `getStats` 获取汇总数据
- **可视化**：使用 `ec-canvas` 或简单 CSS 柱状图展示近7日打卡趋势
- **指标卡片**：总任务数、累计打卡次数、最长连续天数

### 5.3 自定义组件建议

| 组件路径 | 用途 |
|---------|------|
| `components/calendar/index` | 打卡日历组件，接收 `checkinDates` 数组，渲染并高亮已打卡日期 |
| `components/taskCard/index` | 任务卡片组件，展示任务名称、进度条、最近打卡时间 |
| `components/emptyState/index` | 空状态组件，无任务时的引导插画与文案 |

---

## 6. 数据流与业务规则

### 6.1 打卡流程
```
用户点击「打卡」
  → 前端校验：是否已打卡（可本地缓存今日状态，或依赖云函数二次校验）
  → 调用云函数 studyCheckin.doCheckin
    → 云函数查询 checkins：该 openid + taskId + 今日日期是否存在
      → 存在 → 返回 { success: false, msg: '今日已打卡' }
      → 不存在 → 插入记录 → 返回 { success: true }
  → 前端收到成功 → 刷新日历与连续天数 → 显示成功提示
```

### 6.2 删除任务流程
```
用户点击「删除任务」
  → 前端 wx.showModal 确认
  → 调用云函数 studyCheckin.deleteTask
    → 云函数启动数据库事务（如基础库支持）或顺序执行：
      1. 删除 tasks 集合中对应记录
      2. 删除 checkins 集合中 taskId = _id 的所有记录
    → 返回 { success: true }
  → 前端刷新任务列表
```

### 6.3 连续打卡计算（前端实现参考）
```javascript
function calcStreak(checkinDates) {
  // checkinDates: ['2026-06-09', '2026-06-08', '2026-06-06', ...] 已排序倒序
  const today = formatDate(new Date());
  const yesterday = formatDate(new Date(Date.now() - 86400000));
  let streak = 0;
  let expectDate = checkinDates.includes(today) ? today : yesterday;
  for (const d of checkinDates) {
    if (d === expectDate) {
      streak++;
      expectDate = formatDate(new Date(new Date(expectDate).getTime() - 86400000));
    } else {
      break;
    }
  }
  return streak;
}
```

---

## 7. 关键实现 checklist

### 7.1 环境配置
- [ ] `miniprogram/app.js` 填入 `env: 'cloud1-d3gtt6bw9ebef9fdb'`
- [ ] 微信开发者工具登录并关联云环境
- [ ] 确认基础库版本 ≥ 2.21.0（支持云开发较新 API）

### 7.2 数据库初始化（云开发控制台操作）
- [ ] 创建集合 `tasks`
- [ ] 创建集合 `checkins`
- [ ] 配置两集合权限为「仅创建者可读写」
- [ ] 按第 3.3 节创建索引

### 7.3 云函数部署
- [ ] 新建 `cloudfunctions/studyCheckin/`
- [ ] 编写 `index.js`、`config.json`、`package.json`
- [ ] 右键「上传并部署：云端安装依赖」

### 7.4 前端页面开发
- [ ] 创建 4 个页面的 `js/json/wxml/wxss` 文件
- [ ] 配置 `app.json` 页面路由与 TabBar
- [ ] 开发自定义组件（日历、任务卡片）

### 7.5 测试验证
- [ ] 真机调试：验证 openid 隔离，A 用户看不到 B 用户数据
- [ ] 换设备登录：验证数据同步
- [ ] 重复打卡测试：同一天多次点击打卡应被阻止
- [ ] 删除任务测试：确认关联打卡记录被清理

---

## 8. 扩展建议（方向一加分项）

| 功能 | 实现方式 |
|------|---------|
| 打卡提醒 | 使用小程序「订阅消息」或「定时触发器」云函数推送 |
| 数据导出 | 云函数生成 CSV，通过云存储临时链接下载 |
| 学习小组 | 新增 `groups` 集合，支持邀请好友共建小组排行榜 |
| 暗色模式 | 利用 `wx.getSystemInfo` 读取主题，动态切换 CSS 变量 |

---

## 9. 与 Trae 智能体协同建议

利用 Trae 的 Spec 功能与多智能体协同，可按以下分工执行：

| 智能体角色 | 负责范围 | 输出物 |
|-----------|---------|--------|
| 架构师 Agent | 审核数据库设计、云函数接口规范 | 数据库 DDL、API 文档 |
| 后端 Agent | 编写云函数 `studyCheckin` 全部接口 | `cloudfunctions/studyCheckin/` 目录 |
| 前端 Agent A | 开发任务列表页 + 任务表单页 | `pages/index/`、`pages/taskForm/` |
| 前端 Agent B | 开发打卡详情页 + 统计页 + 自定义组件 | `pages/checkin/`、`pages/stats/`、`components/` |
| 测试 Agent | 编写测试用例、验证数据隔离与边界条件 | 测试报告、修复建议 |

**执行顺序**：
1. 先让「架构师 Agent」确认本方案
2. 并行启动「后端 Agent」与「前端 Agent A/B」
3. 最后由「测试 Agent」验收

---

> 本方案遵循微信小程序官方开发规范，兼容云开发标准模式，可直接进入编码实施阶段。

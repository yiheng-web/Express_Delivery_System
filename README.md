# 校园快递收发系统

这是一个用于软件工程课程展示的校园快递收发系统前端演示项目。系统基于 React 18、TypeScript、Vite 和 Ant Design 开发，使用本地 mock 数据与 `localStorage` 模拟完整业务流程，不依赖真实后端即可运行。

项目同时提供了后端 PRD 文档，方便后端同学后续按统一的数据模型、接口和权限规则开发 Spring Boot 后端。

## 功能概览

- 管理员端：数据看板、包裹管理、包裹入库、取件码核销、用户权限查看
- 学生端：我的包裹、取件码展示、在线寄件、发布代拿、代拿大厅、确认完成与评价
- 快递员端：运输到站处理、上门揽收、代拿接单、异常包裹上报
- 本地持久化：业务数据会保存到浏览器 `localStorage`，刷新页面后不会立即丢失
- 后端交接：`docs/backend-prd.md` 中包含后端模块、接口、表结构、状态机和验收标准

## 技术栈

- React 18
- TypeScript
- Vite
- Ant Design
- lucide-react
- localStorage mock 数据持久化

## 目录结构

```text
.
├── docs/
│   └── backend-prd.md        # 后端 PRD 文档
├── src/
│   ├── components/           # 通用组件
│   ├── pages/                # 管理员、学生、快递员页面
│   ├── App.tsx
│   ├── main.tsx
│   ├── mockData.ts           # 演示数据
│   ├── store.tsx             # 全局状态与 localStorage 持久化
│   ├── styles.css
│   └── types.ts              # 业务类型定义
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## 本地运行

请先确保本机已安装 Node.js（18+）。

### 1. 克隆并安装

```bash
git clone <你的仓库地址>
cd <项目目录>

# 安装前端依赖
npm install --registry=https://registry.npmmirror.com

# 安装后端依赖
cd backend && npm install --registry=https://registry.npmmirror.com && cd ..
```

### 2. 启动后端（端口 3000）

```bash
cd backend
npm start
```

首次启动会自动创建数据库和种子数据（5 个用户、4 个包裹等），无需手动操作。

### 3. 启动前端（端口 5173）

打开另一个终端：

```bash
npm run dev
```

### 4. 打开浏览器

```text
http://localhost:5173
```

> 前端开发服务器已配置代理，所有 `/api` 请求会自动转发到后端 `localhost:3000`。打开前端即可直接使用，无需额外配置。

## 测试账号

所有测试账号的密码均为 `123`。

| 角色 | 账号 | 密码 |
| --- | --- | --- |
| 管理员 | admin | 123 |
| 学生 | 13800000001 | 123 |
| 学生 | 13800000002 | 123 |
| 学生 | 13800000003 | 123 |
| 快递员 | 13900000000 | 123 |

## 常用命令

```bash
# 安装依赖
npm install

# 本地开发
npm run dev

# 生产构建
npm run build

# 预览构建结果
npm run preview
```

## 数据说明

当前版本没有连接真实后端，所有业务数据来自 `src/mockData.ts`，并在运行时保存到浏览器 `localStorage`。

如果需要恢复初始演示数据，可以：

- 使用管理员账号登录后，在数据看板点击“重置演示数据”
- 或在浏览器开发者工具中清除该站点的 `localStorage`

## 后端开发说明

后端同学请优先阅读：

```text
docs/backend-prd.md
```

该文档包含：

- 项目背景与目标
- 角色与权限矩阵
- 包裹入库、取件核销、在线寄件、代拿、异常处理流程
- 用户、包裹、代拿订单、寄件申请、通知表结构建议
- REST API 清单
- 状态机说明
- JWT 鉴权建议
- 联调约定与验收标准

推荐后端技术栈：

- Spring Boot 3
- Spring Security + JWT
- MyBatis-Plus
- MySQL 8
- Redis 可选，用于验证码、取件码缓存或热点数据

## Git 提交说明

依赖目录和构建产物不要提交到 GitHub。项目已通过 `.gitignore` 忽略以下内容：

```text
node_modules/
dist/
*.tsbuildinfo
.env
.env.local
```

日常提交流程：

```bash
git status
git add .
git commit -m "docs: add project readme"
git push origin main
```

如果你的默认分支不是 `main`，请用实际分支名替换：

```bash
git branch
git push origin <当前分支名>
```

## 注意事项

- 不要提交 `node_modules`，其他人拉取项目后执行 `npm install` 即可恢复依赖。
- 不要提交真实密钥、数据库密码或 `.env` 文件。
- 如果后续接入真实后端，建议保持前端字段名与 `docs/backend-prd.md` 中的接口字段一致，减少联调成本。

# 家庭点菜系统 - 项目交接文档

## 项目概述

| 项目 | 内容 |
|------|------|
| 项目名称 | family-menu |
| 版本 | 0.1.0 |
| 技术栈 | Next.js 14 + TypeScript + **SQLite** + Prisma + Socket.io |
| 项目路径 | `f:\myworkspace\testAI02_diancai` |

---

## 快速启动

### 方式一：本地开发（默认，已验证）

```bash
# 1. 进入项目目录
cd /d f:\myworkspace\testAI02_diancai

# 2. 安装依赖
npm install

# 3. 初始化数据库（SQLite，会自动创建 dev.db）
npm run db:push

# 4. 启动开发服务器
npm run dev

# 4. 终止nodejs进程
taskkill /F /IM node.exe
```

访问：http://localhost:3000
访问：http://localhost:3000/admin

### 方式二：Docker 部署（MySQL 8.0）

```bash
# 进入项目目录
cd /d f:\myworkspace\testAI02_diancai

# 启动所有服务（MySQL + Next.js）
docker-compose up -d

# 初始化数据库（首次运行）
docker-compose exec app npm run db:push
```

> 注意：Docker 部署需要 MySQL 8.0。本地开发默认使用 SQLite。

---

## 运行环境

### 环境要求

| 组件 | 版本 | 说明 |
|------|------|------|
| Node.js | >= 18 | 推荐 LTS 版本 |
| SQLite | 内置 | 无需单独安装（Prisma 内置） |
| Docker | >= 20.10 | 可选，用于容器化部署 |
| npm | >= 9 | 包管理器 |

### 数据库切换说明

项目默认使用 **SQLite**，适合开发调试。
如需切换到 **MySQL**：

1. 修改 `prisma/schema.prisma`：
   ```prisma
   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
   }
   ```

2. 修改 `.env`：
   ```env
   DATABASE_URL="mysql://user:password@localhost:3306/familymenu"
   ```

3. 重新初始化：
   ```bash
   npm run db:push
   ```

### 环境变量 (.env)

```env
# 数据库（SQLite 默认配置）
DATABASE_URL="file:./dev.db"

# Next.js
NODE_ENV=development
PORT=3000
```

### MySQL 环境变量 (Docker)

```yaml
# docker-compose.yml
MYSQL_ROOT_PASSWORD: rootpass
MYSQL_DATABASE: familymenu
MYSQL_USER: user
MYSQL_PASSWORD: pass
```

---

## 脚本命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 启动开发服务器（Custom Server + Socket.io） |
| `npm run dev:next` | 启动纯 Next.js 开发服务器 |
| `npm run build` | 构建生产版本 |
| `npm run start` | 启动生产服务器 |
| `npm run lint` | 运行 ESLint 检查 |
| `npm run db:migrate` | 数据库迁移（开发用） |
| `npm run db:push` | 推送 schema 到数据库（自动创建表） |
| `npm run db:generate` | 生成 Prisma Client |

---

## 数据库

### 数据库模型

```
Admin (管理员)
├── id, username, password
└── createdAt, updatedAt

Room (房间)
├── id, name, code, displayCode (6位房间码)
├── deadline (截止时间)
├── status (OPEN/LOCKED/CONFIRMED)
├── creatorId
└── relations: roomDishes[], orders[]

Dish (菜品)
├── id, name, imageUrl, localPath
├── category (COLD/HOT/SOUP/STAPLE/DRINK/OTHER)
├── tags, price (价格)
├── isPublic (是否公开给所有房间)
├── validFrom, validTo (有效期)
├── sortOrder
└── relations: roomDishes[], orderItems[]

RoomDish (房间菜品关联)
├── id, roomId, dishId
└── @@unique([roomId, dishId])

UserSession (用户会话)
├── id, userId (稳定用户ID), nickName
└── relations: orders[]

Order (订单)
├── id, userName, roomId, userId
└── relations: items[]

OrderItem (订单明细)
├── id, orderId, dishId
└── @@unique([orderId, dishId])
```

### 初始化数据库

```bash
# 方法1：推送 schema（推荐，用于开发）
npm run db:push

# 方法2：迁移（会产生迁移历史）
npm run db:migrate

# 方法3：仅生成 Client
npm run db:generate
```

### SQLite 数据库文件

- 位置：`prisma/dev.db`
- 可使用 SQLite 工具直接查看：
  ```bash
  # 使用 sqlite3 命令行
  sqlite3 prisma/dev.db ".tables"

  # 或使用 DB Browser for SQLite 查看
  ```

---

## 功能页面

| 路径 | 说明 | 角色 |
|------|------|------|
| `/` | 首页（创建/加入房间） | 所有用户 |
| `/menu/[roomCode]` | 点菜页面 | 普通用户 |
| `/my-order/[roomCode]` | 我的点单 | 普通用户 |
| `/admin/login` | 管理员登录 | 管理员 |
| `/admin` | 管理端仪表盘 | 管理员 |
| `/admin/dishes` | 公共菜品库 | 管理员 |
| `/admin/rooms/[id]/dishes` | 房间菜品选择 | 管理员 |
| `/admin/orders` | 点单汇总 | 管理员 |
| `/admin/settings` | 房间设置 | 管理员 |
| `/admin/menu-export` | 菜单导出 | 管理员 |

---

## API 路由

### 管理员认证

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/admin/login` | 管理员登录 |
| POST | `/api/admin/logout` | 管理员登出 |
| GET | `/api/admin/me` | 获取当前管理员信息 |

### 房间管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/rooms` | 创建房间 |
| GET | `/api/rooms` | 获取所有房间 |
| GET | `/api/rooms/:code` | 通过 displayCode 获取房间 |
| GET | `/api/rooms/id/:id` | 通过 ID 获取房间 |
| PATCH | `/api/rooms/id/:id` | 更新房间（截止时间、状态） |
| DELETE | `/api/rooms/id/:id` | 删除房间 |
| GET | `/api/rooms/deadline-check` | 检查截止时间，定时锁定 |

### 菜品管理（公共菜品库）

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/upload` | 图片上传（限制 5MB） |
| GET | `/api/dishes` | 获取公共菜品列表 |
| POST | `/api/dishes` | 创建菜品 |
| PATCH | `/api/dishes/:id` | 更新菜品 |
| DELETE | `/api/dishes/:id` | 删除菜品 |

### 房间菜品关联

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/room-dishes?roomId=` | 获取房间的菜品 |
| POST | `/api/room-dishes` | 为房间添加菜品 |
| DELETE | `/api/room-dishes/:id` | 从房间移除菜品 |

### 点菜管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/orders` | 提交/更新点单 |
| GET | `/api/orders` | 获取房间点单 |
| DELETE | `/api/orders/:id` | 删除点单 |
| GET | `/api/orders/summary` | 获取点单汇总 |

### 会话管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/sessions` | 获取当前会话 |
| POST | `/api/sessions` | 创建会话（昵称） |

---

## Socket.io 事件

### 客户端 → 服务端

| 事件 | 参数 | 说明 |
|------|------|------|
| `join-room` | roomCode, userId | 加入房间 |
| `leave-room` | roomCode, userId | 离开房间 |
| `order-placed` | roomCode, order | 点单提交 |
| `order-updated` | roomCode, order | 点单更新 |
| `dish-added` | roomCode, dish | 菜品添加 |
| `dish-updated` | roomCode, dish | 菜品更新 |
| `dish-deleted` | roomCode, dishId | 菜品删除 |
| `room-locked` | roomCode | 房间锁定 |
| `room-confirmed` | roomCode | 房间确认 |

### 服务端 → 客户端

| 事件 | 说明 |
|------|------|
| `user-joined` | 用户加入 |
| `user-left` | 用户离开 |
| `order-placed` | 点单事件 |
| `order-updated` | 点单更新 |
| `dish-added` | 菜品添加 |
| `dish-updated` | 菜品更新 |
| `dish-deleted` | 菜品删除 |
| `room-locked` | 房间已锁定 |
| `room-confirmed` | 房间已确认 |

---

## 目录结构

```
f:\myworkspace\testAI02_diancai\
├── docs/                      # 项目文档
│   ├── SPEC.md               # 技术规范
│   ├── DEVELOPMENT.md        # 开发计划
│   ├── CODING_STANDARDS.md   # 编码规范
│   ├── HANDOVER.md          # 交接文档
│   └── README.md             # 项目说明
├── src/                       # 源代码
│   ├── app/                 # Next.js App Router
│   │   ├── api/            # API 路由
│   │   │   ├── dishes/    # 菜品 API
│   │   │   ├── orders/     # 点单 API
│   │   │   ├── rooms/      # 房间 API
│   │   │   ├── sessions/   # 会话 API
│   │   │   └── upload/     # 上传 API
│   │   ├── admin/          # 管理端页面
│   │   ├── menu/           # 用户点菜页面
│   │   ├── my-order/       # 我的点单页面
│   │   ├── page.tsx        # 首页
│   │   └── layout.tsx      # 根布局
│   ├── components/          # React 组件
│   │   ├── room-create.tsx
│   │   ├── room-join.tsx
│   │   ├── dish-card.tsx
│   │   ├── dish-form.tsx
│   │   ├── dish-list.tsx
│   │   ├── countdown-timer.tsx
│   │   └── export-dialog.tsx
│   ├── hooks/               # 自定义 Hooks
│   │   ├── use-socket.ts
│   │   └── use-room.ts
│   ├── lib/                  # 工具库
│   │   ├── prisma.ts
│   │   ├── socket-server.ts
│   │   └── export.ts
│   └── types/               # 类型定义
│       └── index.ts
├── prisma/
│   ├── schema.prisma        # 数据库模型
│   └── dev.db                # SQLite 数据库文件
├── server.ts                 # Custom Server (Socket.io)
├── docker-compose.yml        # Docker 配置
├── package.json
├── .env                      # 环境变量
└── .gitignore
```

---

## 常见问题

### 1. SQLite 数据库不存在

```bash
# 重新初始化数据库
npm run db:push
```

### 2. Docker 构建失败

```bash
# 清理 Docker 缓存
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

### 3. 关闭开发服务器

```bash
# 方法1：在运行服务器的终端按 Ctrl+C

# 方法2：强制结束 node 进程
taskkill /F /IM node.exe
```

### 4. 端口占用

```bash
# 检查 3000 端口
netstat -ano | findstr :3000

# 结束占用进程
taskkill /PID <PID> /F

# 或使用 Docker
docker-compose down
```

### 5. 重新初始化数据库

```bash
# 删除数据库文件
rm prisma/dev.db

# 重新创建
npm run db:push
```

### 6. 切换到 MySQL 后出现问题

```bash
# 确认 schema.prisma provider 为 mysql
# 确认 .env DATABASE_URL 正确

# 清理并重新生成
rm -rf node_modules/.prisma
npm run db:push
```

---

## 项目状态

| 阶段 | 状态 | 说明 |
|------|------|------|
| Phase 1: 项目初始化 | ✅ 完成 | Next.js + Prisma + SQLite |
| Phase 2: 数据库重构 | ⏳ 待开发 | Admin + Dish新字段 + RoomDish |
| Phase 3: 管理员认证 | ⏳ 待开发 | 登录/登出/权限拦截 |
| Phase 4: 公共菜品库 | ⏳ 待开发 | 全局菜品管理 |
| Phase 5: 房间菜品选择 | ⏳ 待开发 | RoomDish 关联 |
| Phase 6: 功能验证 | ⏳ 待开发 | 汇总/导出/设置验证 |
| Phase 7-8: 截止确认 + 导出 | ✅ 页面已创建 | 需根据新数据模型调整 |
| Build | ✅ 通过 | |
| 运行时测试 | ⚠️ 需重新验证 | 数据库结构变更后 |

---

## 联系方式

如有问题，请检查 docs/ 目录下的相关文档：
1. docs/SPEC.md - 完整技术规范
2. docs/CODING_STANDARDS.md - 编码规范
3. docs/DEVELOPMENT.md - 开发计划

---

*文档更新时间: 2026-03-28*

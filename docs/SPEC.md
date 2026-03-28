# 家庭点菜系统 - 技术规范文档

## 1. 项目概述

**项目名称**: Family Menu（家庭点菜系统）

**核心功能**: 管理端上传菜品，家庭成员实时点菜，自动汇总人数，最终导出菜单图片

**目标用户**: 5-20人的家庭成员（包括长辈），支持多人同时在线点菜

**部署方式**: 本地优先（局域网）→ 后期迁移云服务器

**开发方式**: 规范开发，注重代码质量和架构设计

---

## 2. 功能需求

### 2.1 核心功能（ MVP ）

| 功能 | 描述 | 优先级 |
|------|------|--------|
| **管理员登录** | 管理员账号密码登录，保护管理端功能 | P0 |
| 公共菜品库 | 全局菜品库，管理员统一管理菜品 | P0 |
| 房间菜品选择 | 管理员为房间选择菜品（从公共库选择） | P0 |
| 菜品授权 | 菜品可设置为公开（所有房间可用）或指定房间可用 | P0 |
| 菜品属性 | 支持价格(price)、有效期(validFrom/validTo) | P0 |
| 批量菜品上传 | 支持一次性上传多个菜品 | P0 |
| 实时点菜 | 用户选择菜品，系统实时显示「谁点了什么」 | P0 |
| 点菜统计 | 自动汇总每个菜品的点菜人数 | P0 |
| 截止时间锁定 | 管理端设置截止时间，到点自动锁定点菜功能 | P0 |
| 订单确认 | 管理端确认最终菜单，锁定结果 | P0 |
| 菜品分类管理 | 分类（凉菜/热菜/汤羹/主食/饮品）+ 标签（辣/素食/过敏） | P0 |
| 菜单图片导出 | 导出完整菜单大图（支持手机分享和A4打印两种分辨率） | P1 |
| 点菜结果图片导出 | 导出已点菜品清单图片 | P1 |

### 2.2 扩展功能（后续迭代）

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 微信扫码登录 | 预留OAuth接口 | P2 |
| 历史菜单存档 | 保存历次菜单记录 | P2 |
| 菜品编辑冲突警告 | 多人同时编辑同一菜品时提示 | P2 |
| 消息通知 | 点菜提醒、截止提醒 | P2 |
| 离线重连恢复 | 网络中断后自动恢复点菜状态 | P2 |

### 2.3 不需要的功能

- 菜品库存管理（非餐厅场景，不需要限量）
- 菜单复制/复用（每次手动创建）
- 订单修改（提交后不可改，由管理员解锁）

---

## 3. 技术架构

### 3.1 技术栈选型

| 层级 | 技术选型 | 理由 |
|------|----------|------|
| **编程语言** | TypeScript | 强类型、全栈统一语言、前后端均使用 TypeScript |
| **前端框架** | Next.js 14 (App Router) | SSR + API Routes 一体化，前后端统一框架，降低部署复杂度 |
| **UI 组件库** | Tailwind CSS + shadcn/ui | 快速开发、支持响应式、设计感与简洁并存 |
| **数据库** | SQLite + Prisma ORM (默认)<br/>MySQL (可选部署) | 开发便捷、无需安装配置、生产环境可用 Docker+MySQL |
| **实时通信** | Socket.io | 成熟的实时双向通信，实现「谁点了什么」的协作感知 |
| **图片存储** | 本地文件系统（初期）→ 云存储（后期） | 统一上传接口，后期可切换到OSS/S3 |
| **图片导出** | html2canvas + jsPDF | 将页面DOM渲染为图片，支持打印分辨率 |
| **容器化** | Docker + Docker Compose | 本地一键启动，后期无缝迁移到云服务器 |
| **认证** | 管理员：账号密码登录<br/>用户：昵称+房间号 | 管理员需登录，用户自由加入 |

### 3.2 项目结构

```
family-menu/
├── prisma/                     # Prisma ORM
│   └── schema.prisma          # 数据模型
├── src/
│   ├── app/                   # Next.js App Router
│   │   ├── (admin)/           # 管理端路由组
│   │   │   ├── dishes/        # 菜品管理
│   │   │   ├── orders/        # 订单汇总
│   │   │   └── settings/      # 房间设置
│   │   ├── (user)/            # 用户端路由组
│   │   │   ├── menu/          # 浏览菜单
│   │   │   └── my-order/      # 我的点单
│   │   ├── api/               # API Routes（部分保留，文件上传等）
│   │   │   ├── dishes/
│   │   │   ├── orders/
│   │   │   ├── rooms/
│   │   │   ├── sessions/
│   │   │   └── upload/
│   │   └── page.tsx           # 入口/创建房间
│   ├── components/            # React 组件
│   │   ├── ui/                # shadcn/ui 基础组件
│   │   ├── dish-card.tsx      # 菜品卡片
│   │   ├── dish-form.tsx      # 菜品上传表单
│   │   ├── dish-list.tsx      # 菜品管理列表
│   │   ├── menu-grid.tsx      # 菜单网格
│   │   ├── order-list.tsx     # 点菜清单
│   │   ├── order-summary.tsx  # 订单汇总
│   │   ├── room-card.tsx      # 房间卡片
│   │   ├── room-join.tsx      # 加入房间
│   │   ├── room-create.tsx    # 创建房间
│   │   ├── countdown-timer.tsx # 倒计时
│   │   ├── user-avatar.tsx    # 用户头像
│   │   └── export-dialog.tsx  # 导出弹窗
│   ├── hooks/                 # 自定义 Hooks
│   │   ├── use-socket.ts      # Socket.io 连接
│   │   ├── use-dishes.ts      # 菜品数据
│   │   ├── use-orders.ts      # 点菜数据
│   │   ├── use-room.ts        # 房间数据
│   │   └── use-session.ts     # Session 管理
│   ├── lib/                   # 工具库
│   │   ├── prisma.ts          # Prisma Client
│   │   ├── socket.ts          # Socket.io Server
│   │   ├── export.ts          # 导出图片工具
│   │   ├── auth.ts            # Session 工具
│   │   └── upload.ts          # 文件上传工具
│   └── styles/                # 全局样式
├── server.ts                  # 自定义 Server（支持 Socket.io）
├── public/                    # 静态资源
├── uploads/                   # 上传文件目录
├── docker-compose.yml         # Docker 配置
├── Dockerfile                 # 构建配置
└── package.json
```

---

## 4. 数据模型

### 4.1 Prisma Schema

```prisma
// prisma/schema.prisma

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

// 管理员账户
model Admin {
  id        String   @id @default(cuid())
  username  String   @unique
  password  String   // bcrypt 加密存储
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Room {
  id          String    @id @default(cuid())
  name        String    # 房间名称，如「2024春节家庭聚会」
  code        String    @unique @default(cuid())
  displayCode String    @unique # 6位人类可读房间码
  deadline    DateTime? # 点菜截止时间
  status      String    @default("OPEN") # OPEN / LOCKED / CONFIRMED
  creatorId  String    # 创建者 userId
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  roomDishes RoomDish[]
  orders      Order[]
}

model Dish {
  id          String    @id @default(cuid())
  name        String    # 菜品名称
  imageUrl    String?   # 图片URL
  localPath   String?   # 本地路径
  category    String    @default("OTHER") # COLD/HOT/SOUP/STAPLE/DRINK/OTHER
  tags        String    # 逗号分隔：辣,素食,海鲜
  price       Float?    # 价格，可选
  isPublic    Boolean   @default(false) # 公开给所有房间
  validFrom   DateTime? # 有效期开始
  validTo     DateTime? # 有效期结束
  sortOrder   Int       @default(0)
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  roomDishes  RoomDish[]
  orderItems  OrderItem[]
}

// 房间-菜品关联表（可选菜品）
model RoomDish {
  id      String @id @default(cuid())
  roomId  String
  dishId  String
  room    Room   @relation(fields: [roomId], references: [id], onDelete: Cascade)
  dish    Dish   @relation(fields: [dishId], references: [id], onDelete: Cascade)

  @@unique([roomId, dishId])
}

model UserSession {
  id        String   @id @default(cuid())
  userId    String   @unique @default(cuid())
  nickName  String
  createdAt DateTime @default(now())
  lastSeenAt DateTime @updatedAt

  orders Order[]
}

model Order {
  id        String   @id @default(cuid())
  userName  String
  roomId    String
  userId    String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  room    Room        @relation(fields: [roomId], references: [id], onDelete: Cascade)
  user    UserSession @relation(fields: [userId], references: [id])
  items   OrderItem[]
}

model OrderItem {
  id      String @id @default(cuid())
  orderId String
  dishId  String
  order   Order  @relation(fields: [orderId], references: [id], onDelete: Cascade)
  dish    Dish   @relation(fields: [dishId], references: [id])

  @@unique([orderId, dishId])
}
```

---

## 5. API 设计

### 5.1 RESTful API

| 方法 | 路径 | 描述 |
|------|------|------|
| **房间管理** | | |
| POST | `/api/rooms` | 创建房间（返回 roomId + displayCode） |
| GET | `/api/rooms/:code` | 通过 displayCode 获取房间信息 |
| GET | `/api/rooms/id/:id` | 通过 roomId 获取房间详细信息 |
| PATCH | `/api/rooms/:id` | 更新房间（设置截止时间、锁定等，仅管理员） |
| DELETE | `/api/rooms/:id` | 删除房间（仅管理员） |
| **用户会话** | | |
| POST | `/api/sessions` | 创建/加入会话（传入昵称，返回 userId + 自动加入房间） |
| GET | `/api/sessions/:userId` | 获取用户会话信息 |
| **菜品管理** | | |
| POST | `/api/dishes` | 创建菜品（支持批量，仅管理员） |
| GET | `/api/dishes?roomId=` | 获取房间的所有菜品 |
| PATCH | `/api/dishes/:id` | 更新菜品（仅管理员） |
| DELETE | `/api/dishes/:id` | 删除菜品（仅管理员） |
| **点菜管理** | | |
| POST | `/api/orders` | 提交/更新点单 |
| GET | `/api/orders?roomId=` | 获取房间所有点单（含汇总） |
| DELETE | `/api/orders/:id` | 取消点单（仅本人或管理员） |
| GET | `/api/orders/summary?roomId=` | 获取点菜汇总（每个菜的点数人数） |
| **文件上传** | | |
| POST | `/api/upload` | 上传图片（返回 { url, localPath }，限制 5MB，仅 jpg/png/webp） |

### 5.2 WebSocket 事件（Socket.io）

| 事件名 | 方向 | 描述 |
|--------|------|------|
| `join-room` | Client→Server | 用户加入房间 |
| `leave-room` | Client→Server | 用户离开房间 |
| `dish-added` | Server→Client | 新菜品添加 |
| `dish-updated` | Server→Client | 菜品更新 |
| `dish-deleted` | Server→Client | 菜品删除 |
| `order-placed` | Server→Client | 有人提交点单 |
| `order-updated` | Server→Client | 点单更新 |
| `room-locked` | Server→Client | 房间已锁定 |
| `room-confirmed` | Server→Client | 房间已确认 |

---

## 6. 界面设计

### 6.1 页面结构

```
/                       # 首页/创建或加入房间
/admin                  # 管理端（菜品管理、汇总导出）
  /admin/dishes         # 菜品列表 + 上传
  /admin/orders         # 点单汇总 + 导出
  /admin/settings       # 房间设置（截止时间、状态）
/menu/:roomCode         # 用户端 - 菜单浏览 + 点菜
/my-order/:roomCode     # 用户端 - 我的点单
```

### 6.2 视觉风格

- **配色**: 温暖的中式风格（参考：#C41E3A 中国红 + 米白背景）
- **字体**: 系统默认字体，菜品名称稍大，正文舒适可读
- **按钮**: 大尺寸，适合触屏和长辈使用（最小点击区域 44x44px）
- **间距**: 宽松排版，避免拥挤
- **响应式**: 移动端优先（375px基准），平板/桌面端自适应

### 6.3 核心组件

| 组件 | 说明 |
|------|------|
| `DishCard` | 菜品卡片：图片 + 名称 + 分类标签 + 点菜按钮 |
| `DishForm` | 菜品表单：图片上传/URL输入 + 名称 + 分类 + 标签选择 |
| `OrderBadge` | 显示某菜品的点菜人数，如「3人点」 |
| `UserAvatar` | 圆形头像 + 昵称，显示在线状态 |
| `CountdownTimer` | 倒计时组件，截止前显示醒目提示 |
| `ExportDialog` | 导出弹窗：选择分辨率、预览、下载 |
| `SummaryTable` | 汇总表格：菜品 | 分类 | 人数 | 详情 |

---

## 7. 关键实现细节

### 7.1 实时协作实现

```
用户A点菜 → POST /api/orders
         → Socket.io broadcast 'order-placed'
         → 所有在线用户收到事件
         → 前端更新「X人点了这道菜」
```

### 7.2 图片导出实现

```typescript
// 使用 html2canvas 渲染 DOM 为 Canvas
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

async function exportMenuAsImage(element: HTMLElement, options: ExportOptions) {
  // 1. 渲染为 Canvas（支持 2x 分辨率用于打印）
  const canvas = await html2canvas(element, {
    scale: options.print ? 2 : 1,
    useCORS: true,
  });

  // 2. 转为图片或 PDF
  if (options.format === 'pdf') {
    const pdf = new jsPDF('p', 'mm', 'a4');
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);
    pdf.save(`menu-${Date.now()}.pdf`);
  } else {
    const link = document.createElement('a');
    link.download = `menu-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }
}
```

### 7.3 房间状态流转

```
[创建房间] → OPEN（开放点菜）
                ↓
          用户点菜/截止时间到
                ↓
            LOCKED（已截止）
                ↓
          管理员确认
                ↓
           CONFIRMED（已确认）
```

### 7.4 冲突处理策略

当检测到菜品正在被多人同时编辑时：
1. 前端显示警告：「此菜品正被其他人编辑」
2. 后入的编辑请求被拒绝（基于 `updatedAt` 时间戳乐观锁）
3. 编辑者需要刷新获取最新内容

### 7.5 Socket.io + Next.js 集成架构

Next.js App Router 的 API Routes 是 Serverless 架构，无法维持 WebSocket 长连接。需要采用以下方案：

```typescript
// custom server 方案：server.ts
import { createServer } from 'http';
import { parse } from 'url';
import next from 'next';
import { Server } from 'socket.io';

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url!, true);
    handle(req, res, parsedUrl);
  });

  const io = new Server(httpServer, {
    path: '/api/socketio',
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
  });

  io.on('connection', (socket) => {
    socket.on('join-room', (roomCode) => {
      socket.join(roomCode);
    });
    socket.on('leave-room', (roomCode) => {
      socket.leave(roomCode);
    });
    // ... 其他事件
  });

  httpServer.listen(3000);
});
```

**备选方案**：使用第三方实时服务（Pusher、Ably）降低自托管复杂度

### 7.6 安全考虑

| 风险 | 应对措施 |
|------|----------|
| 管理端暴力访问 | 管理端路径添加随机前缀（如 /admin-a7b3c9/） |
| 用户冒充管理员 | 管理员权限写入数据库验证，不依赖前端 |
| 图片上传攻击 | 文件类型白名单 + 文件大小限制（5MB）+ 文件名随机化 |
| 房间码暴力枚举 | 使用 nanoid 生成足够长的随机码 |
| SQL 注入 | Prisma ORM 自动防护 |
| XSS | React 默认防护 + 图片 URL 需校验 |

### 7.7 Session 管理

用户加入房间时：
1. 首次访问输入昵称
2. 后端生成 `userId`（cuid）存入 HTTP-only Cookie
3. 后续请求自动携带 Cookie，后端通过 Cookie 获取 userId
4. 关闭浏览器后 Cookie 仍保留（30天过期），再次访问无需重新输入昵称

---

## 8. 部署方案

### 8.1 本地部署（初期）

```yaml
# docker-compose.yml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: "mysql://user:pass@db:3306/familymenu"
    volumes:
      - ./uploads:/app/uploads
    depends_on:
      - db

  db:
    image: mysql:8
    environment:
      MYSQL_ROOT_PASSWORD: rootpass
      MYSQL_DATABASE: familymenu
      MYSQL_USER: user
      MYSQL_PASSWORD: pass
    volumes:
      - mysqldata:/var/lib/mysql

volumes:
  mysqldata:
```

### 8.2 云端迁移（后期）

- 更换 `DATABASE_URL` 为云 MySQL（如 阿里云RDS、腾讯云DB）
- 图片存储切换到 OSS/S3/COS
- Nginx 反向代理 + SSL 证书

---

## 9. 风险与权衡

| 风险 | 应对策略 |
|------|----------|
| Firebase 成本不可控 | 不使用 Firebase，采用自建 MySQL |
| 多人同时编辑冲突 | 乐观锁 + 冲突警告提示 |
| 微信OAuth需要域名和备案 | 作为后期功能，预留接口 |
| 图片占用大量存储 | 后期接入云存储，本地定期清理 |
| 断网导致点菜丢失 | 提交时做本地状态暂存，重连后自动同步 |

---

## 10. MVP 范围（第一版）

### 必须完成

- [ ] 房间创建/加入（昵称+房间码）
- [ ] 管理端：单个/批量菜品上传
- [ ] 用户端：菜单浏览
- [ ] 用户端：点菜/取消
- [ ] 实时显示「X人点了这道菜」
- [ ] 点菜截止后自动锁定
- [ ] 管理端：点菜汇总
- [ ] Docker 一键部署

### 可延后

- [ ] 菜单图片导出
- [ ] 点菜结果图片导出
- [ ] 菜品编辑冲突警告
- [ ] 历史菜单存档
- [ ] 微信OAuth登录

---

## 11. 开发计划建议

| 阶段 | 周期 | 内容 |
|------|------|------|
| Phase 1 | 第1周 | 项目初始化：Next.js + Prisma + SQLite + Docker (可选) |
| Phase 2 | 第2周 | 管理端：房间CRUD + 菜品上传（支持批量） |
| Phase 3 | 第3周 | 用户端：菜单浏览 + 点菜功能 |
| Phase 4 | 第4周 | 实时同步：Socket.io 集成 + 点菜统计 |
| Phase 5 | 第5周 | 管理端：汇总页面 + 截止/锁定逻辑 |
| Phase 6 | 第6周 | 图片导出功能 + 样式优化 + 测试 |
| Phase 7 | 第7周 | 部署上线 + 文档编写 |

---

**文档版本**: v2.0
**最后更新**: 2026-03-28

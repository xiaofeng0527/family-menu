# 家庭点菜系统 - 开发规范与任务分解

## 编码规范

详见 [CODING_STANDARDS.md](./CODING_STANDARDS.md)，所有贡献者必须遵守。

---

## 任务分解计划

### Phase 1：项目初始化（已完成）
| 任务 | 依赖 | 说明 |
|------|------|------|
| 1.1 初始化 Next.js 14 项目 | 无 | `npx create-next-app@14 --typescript --tailwind --app` |
| 1.2 安装依赖 | 1.1 | Prisma, Socket.io, nanoid, html2canvas, jspdf, etc. |
| 1.3 配置 Prisma + SQLite | 1.2 | `prisma init`，配置 schema（默认 SQLite） |
| 1.4 创建 custom server (server.ts) | 1.1 | 支持 Socket.io 的自定义服务器 |
| 1.5 配置 Docker + docker-compose | 1.3 | MySQL 8.0 + Next.js 一键启动（可选） |
| 1.6 配置 ESLint + Prettier | 1.1 | 代码格式化规范 |

### Phase 2：数据库重构
| 任务 | 依赖 | 说明 |
|------|------|------|
| 2.1 添加 Admin 模型 | Phase 1 | 管理员账户表（username, password） |
| 2.2 修改 Dish 模型 | 2.1 | 移除 roomId，添加 isPublic, price, validFrom, validTo |
| 2.3 添加 RoomDish 中间表 | 2.2 | 房间-菜品关联表 |
| 2.4 更新 Schema | 2.3 | 执行 `prisma db push` |
| 2.5 添加 bcrypt 依赖 | 2.1 | `npm install bcrypt` |

### Phase 3：管理员认证
| 任务 | 依赖 | 说明 |
|------|------|------|
| 3.1 管理员登录页面 | Phase 2 | /admin/login |
| 3.2 登录 API | 3.1 | POST /api/admin/login |
| 3.3 登出 API | 3.2 | POST /api/admin/logout |
| 3.4 Session 管理 | 3.2 | HTTP-only Cookie |
| 3.5 管理端权限拦截 | 3.4 | 未登录重定向到登录页 |

### Phase 4：公共菜品库
| 任务 | 依赖 | 说明 |
|------|------|------|
| 4.1 菜品 CRUD API 重构 | Phase 3 | /api/dishes（全局菜品） |
| 4.2 批量上传菜品 | 4.1 | 支持一次上传多个菜品 |
| 4.3 菜品表单组件重构 | 4.2 | 添加价格、有效期字段 |
| 4.4 菜品列表组件重构 | 4.3 | 支持按分类/授权筛选 |
| 4.5 公共菜品管理页面 | 4.4 | /admin/dishes |

### Phase 5：房间菜品选择
| 任务 | 依赖 | 说明 |
|------|------|------|
| 5.1 RoomDish API | Phase 4 | POST/DELETE /api/room-dishes |
| 5.2 房间菜品选择组件 | 5.1 | 从公共库选择菜品 |
| 5.3 房间菜品配置页面 | 5.2 | /admin/rooms/:id/dishes |
| 5.4 菜品授权逻辑 | 5.3 | isPublic 或 RoomDish 关联 |

### Phase 6：功能验证与修复
| 任务 | 依赖 | 说明 |
|------|------|------|
| 6.1 点菜汇总功能验证 | Phase 5 | /admin/orders |
| 6.2 菜单导出功能验证 | 6.1 | /admin/menu-export |
| 6.3 房间设置功能验证 | 6.2 | /admin/settings |
| 6.4 Socket.io 实时同步 | Phase 3 | 验证事件触发 |

### Phase 7：截止与确认（已完成）
| 任务 | 依赖 | 说明 |
|------|------|------|
| 7.1 截止时间设置 UI | Phase 3 | 管理端 settings 页面 |
| 7.2 定时锁定任务 | 7.1 | 检查 deadline，自动锁定房间 |
| 7.3 倒计时组件 | 7.1 | countdown-timer.tsx |
| 7.4 锁定状态禁止点菜 | 7.2 | 前端判断 + 后端验证 |
| 7.5 确认菜单功能 | 7.2 | 管理端确认按钮 |
| 7.6 解锁重置功能 | 7.5 | 管理员可重新开放修改 |

### Phase 8：图片导出（已完成）
| 任务 | 依赖 | 说明 |
|------|------|------|
| 8.1 汇总导出图片 | Phase 6 | 导出订单汇总为图片 |
| 8.2 菜单导出图片 | 8.1 | 导出完整菜单为图片 |
| 8.3 A4 打印支持 | 8.2 | jsPDF 生成 PDF |
| 8.4 导出弹窗组件 | 8.3 | export-dialog.tsx（分辨率选择）|

### Phase 9：样式 + 优化
| 任务 | 依赖 | 说明 |
|------|------|------|
| 9.1 Tailwind 主题配置 | Phase 1 | 中国红配色 + 字体 |
| 9.2 移动端适配 | 9.1 | 响应式布局 |
| 9.3 加载状态 | 9.1 | skeleton + spinner |
| 9.4 错误提示 | 9.1 | toast 组件 |
| 9.5 图片懒加载 | Phase 4 | next/image |

### Phase 10：测试 + 部署
| 任务 | 依赖 | 说明 |
|------|------|------|
| 10.1 单元测试 | Phase 9 | Vitest + React Testing Library |
| 10.2 E2E 测试 | 10.1 | Playwright |
| 10.3 Docker 构建优化 | 10.2 | 多阶段构建 |
| 10.4 本地部署验证 | 10.3 | docker-compose up |
| 10.5 文档完善 | 10.4 | README + API 文档 |

---

## 任务依赖关系图

```
Phase 1 ──┬── Phase 2 ──┬── Phase 3 ──┬── Phase 4 ──┬── Phase 5 ──┬── Phase 6
          │             │             │             │             │
          │             │             │             │             └── Phase 7
          │             │             │             │             └── Phase 8
          │             │             │             │
          │             │             │             └── Phase 9
          │             │             │
          │             │             └── Phase 9
          │             │
          │             └── Phase 9
          │
          └── Phase 9
```

---

## 关键里程碑

| 里程碑 | 完成条件 |
|--------|----------|
| **M1 可运行 Demo** | Phase 1-6（管理员认证 + 公共菜品库 + 房间菜品选择） |
| **M2 完整功能** | Phase 1-8（包含实时同步和导出） |
| **M3 生产可用** | Phase 1-10（测试完备，可部署） |

---

**文档版本**: v2.0
**最后更新**: 2026-03-28

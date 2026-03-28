# 家庭点菜系统

一个基于 Next.js 14 的家庭聚会点菜应用，支持多人实时点菜、图片导出等功能。

## 快速开始

请查看 [HANDOVER.md](./HANDOVER.md) 获取完整的项目交接文档，包括：

- 快速启动脚本
- 运行环境配置
- 功能说明
- API 文档

## 项目文档

| 文档 | 说明 |
|------|------|
| [SPEC.md](./SPEC.md) | 技术规范 |
| [DEVELOPMENT.md](./DEVELOPMENT.md) | 开发计划与任务分解 |
| [CODING_STANDARDS.md](./CODING_STANDARDS.md) | 编码规范 |
| [HANDOVER.md](./HANDOVER.md) | 项目交接文档 |

## 技术栈

- **前端**: Next.js 14 + TypeScript + Tailwind CSS
- **数据库**: SQLite (默认) / MySQL (可选)
- **ORM**: Prisma
- **实时通信**: Socket.io
- **图片导出**: html2canvas + jsPDF

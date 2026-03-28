# 编码规范

> 家庭点菜系统 - 统一代码规范，所有贡献者必须遵守

---

## 1. TypeScript

- [ ] 启用严格模式 `"strict": true`
- [ ] 禁止使用 `any`，使用 `unknown` 代替需要灵活处理的类型
- [ ] 所有接口和类型定义必须使用 `type` 或 `interface`
- [ ] 枚举使用 `enum`（有明确语义时）或 `const enum`
- [ ] 避免类型断言 `as`，优先使用类型守卫

```typescript
// Good
type User = {
  id: string;
  name: string;
};

// Good
function isString(value: unknown): value is string {
  return typeof value === 'string';
}

// Bad
const value: any = something();
```

---

## 2. React 组件

- [ ] 使用函数式组件 + Hooks，**禁止使用 Class 组件**
- [ ] 组件文件使用 PascalCase，如 `DishCard.tsx`
- [ ] 每个组件单独一个文件
- [ ] Props 接口命名：`[ComponentName]Props`
- [ ] 组件尽量保持单一职责

```typescript
// Good
interface DishCardProps {
  dish: Dish;
  orderCount: number;
  onOrder: (dishId: string) => void;
}

export function DishCard({ dish, orderCount, onOrder }: DishCardProps) {
  return (/* ... */);
}
```

---

## 3. 文件与命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase.tsx | `DishCard.tsx` |
| 工具/库文件 | camelCase.ts | `socket.ts` |
| 页面文件 | page.tsx | page.tsx |
| 布局文件 | layout.tsx | layout.tsx |
| Hook 文件 | use-*.ts | `use-socket.ts` |
| API 文件 | route.ts | route.ts |

---

## 4. API 响应格式

所有 API 必须使用统一响应格式：

```typescript
// 成功响应
{
  "data": T,        // 业务数据
  "error": null,
  "message": "操作成功"
}

// 错误响应
{
  "data": null,
  "error": "错误描述",
  "message": "用户友好的提示信息"
}
```

### API 路由示例

```typescript
// src/app/api/dishes/route.ts
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get('roomId');

    if (!roomId) {
      return Response.json({
        data: null,
        error: '缺少 roomId 参数',
        message: '请提供房间ID',
      }, { status: 400 });
    }

    const dishes = await prisma.dish.findMany({ where: { roomId } });

    return Response.json({
      data: dishes,
      error: null,
      message: '获取成功',
    });
  } catch (err) {
    return Response.json({
      data: null,
      error: err instanceof Error ? err.message : '未知错误',
      message: '获取菜品失败',
    }, { status: 500 });
  }
}
```

---

## 5. 错误处理

- [ ] 所有 `async/await` 必须使用 `try/catch`
- [ ] 错误日志需要记录堆栈信息
- [ ] 用户展示的错误信息要友好，不暴露内部细节
- [ ] 优先返回有意义的错误码和消息

```typescript
// Good
async function createDish(data: CreateDishInput) {
  try {
    const dish = await prisma.dish.create({ data });
    return dish;
  } catch (error) {
    console.error('[createDish] 创建菜品失败:', error);
    throw new AppError('创建菜品失败，请稍后重试', 'DISH_CREATE_FAILED');
  }
}
```

---

## 6. 数据库操作（Prisma）

- [ ] **禁止直接写 SQL**，全部通过 Prisma Client
- [ ] 使用 Prisma Studio 进行数据预览和调试
- [ ] 迁移脚本需要团队 review
- [ ] 生产环境数据库操作需要确认影响范围

### Prisma 查询示例

```typescript
// Good - 使用 Prisma
const dishes = await prisma.dish.findMany({
  where: { roomId },
  include: {
    orderItems: {
      select: { orderId: true },
    },
  },
  orderBy: { sortOrder: 'asc' },
});

// Bad - 直接 SQL
const dishes = await prisma.$queryRaw`SELECT * FROM dishes WHERE room_id = ${roomId}`;
```

---

## 7. 安全规范

- [ ] 用户输入必须校验，不信任任何 client 数据
- [ ] 禁止在 client 端暴露敏感信息（如 API Key、管理路径）
- [ ] 文件上传必须校验类型和大小
- [ ] 管理端路径添加随机前缀

---

## 8. Git 提交规范

格式：`<type>: <subject>`

| type | 说明 |
|------|------|
| feat | 新功能 |
| fix | 修复 bug |
| docs | 文档更新 |
| style | 代码格式（不影响功能）|
| refactor | 重构 |
| test | 测试相关 |
| chore | 构建/工具相关 |

```bash
# Good
git commit -m "feat: 添加菜品批量上传功能"
git commit -m "fix: 修复房间码重复问题"
git commit -m "docs: 更新 API 文档"

# Bad
git commit -m "update"
git commit -m "fix stuff"
```

---

## 9. 目录结构规范

```
src/
├── app/                    # Next.js App Router
│   ├── (admin)/           # 路由组：管理端（注意前缀随机化）
│   ├── (user)/            # 路由组：用户端
│   ├── api/               # API Routes
│   └── page.tsx           # 首页
├── components/            # React 组件
│   ├── ui/                # shadcn/ui 基础组件
│   └── *.tsx              # 业务组件
├── hooks/                 # 自定义 Hooks（use-*）
├── lib/                   # 工具库
│   ├── prisma.ts          # Prisma Client
│   └── *.ts               # 其他工具
└── types/                 # 全局类型定义
```

---

## 10. 注释规范

- [ ] 复杂业务逻辑需要注释说明
- [ ] 公共 API 需要 JSDoc 注释
- [ ] 禁止注释无用代码（直接删除）
- [ ] TODO/FIXME 必须附带 Issue 或负责人

```typescript
/**
 * 创建房间
 * @param name - 房间名称
 * @param creatorId - 创建者用户ID
 * @returns 创建的房间信息
 */
async function createRoom(name: string, creatorId: string) {
  // TODO: 添加房间人数限制验证 (issue: #23)
}
```

---

## 工具配置

### ESLint

```json
{
  "extends": ["next/core-web-vitals"],
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/no-unused-vars": ["error", { "argsIgnorePattern": "^_" }]
  }
}
```

### Prettier

```json
{
  "semi": true,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5",
  "printWidth": 100
}
```

---

**最后更新**: 2026-03-27

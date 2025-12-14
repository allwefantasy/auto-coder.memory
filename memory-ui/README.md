# Memory Hub - AutoCoder Memory UI

一个现代化的 Web 界面，用于管理和检索 AutoCoder Memory 服务中的记忆数据。

## 功能特性

- 🏢 **组织与项目管理** - 创建和管理多个记忆项目
- 🧠 **情景记忆** - 记录对话历史、交互事件等时序性信息
- 📚 **语义记忆** - 存储知识、事实、概念等持久性信息
- 🔍 **智能搜索** - 基于 RAG 的语义搜索，支持流式响应
- 📊 **系统监控** - 实时查看服务运行状态和资源使用情况

## 快速开始

### 前置要求

- Node.js 18+
- 运行中的 AutoCoder Memory 服务（默认 http://localhost:8080）

### 安装

```bash
# 进入项目目录
cd memory-ui

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000 开始使用。

### 配置

创建 `.env.local` 文件配置 API 地址：

```bash
# API 服务地址
NEXT_PUBLIC_API_URL=http://localhost:8080

# API 密钥（可选）
NEXT_PUBLIC_API_KEY=your-api-key
```

## 使用说明

### 1. 创建项目

1. 点击导航栏的「项目」
2. 点击「新建项目」按钮
3. 输入组织 ID、项目 ID 和描述
4. 点击创建

### 2. 添加记忆

1. 进入项目详情页
2. 点击「添加记忆」按钮
3. 选择记忆类型（情景记忆或语义记忆）
4. 输入记忆内容和元数据
5. 点击添加

### 3. 搜索记忆

1. 在项目详情页点击「智能搜索」
2. 或使用导航栏的「搜索」页面
3. 输入自然语言问题
4. AI 将根据记忆库生成回答

## 技术栈

- **Next.js 15** - React 框架
- **TypeScript** - 类型安全
- **Tailwind CSS** - 样式
- **Lucide Icons** - 图标

## 项目结构

```
memory-ui/
├── src/
│   ├── app/                 # 页面
│   │   ├── page.tsx         # 首页
│   │   ├── projects/        # 项目管理
│   │   ├── search/          # 搜索页面
│   │   ├── metrics/         # 系统指标
│   │   └── settings/        # 设置页面
│   ├── components/          # 组件
│   │   ├── layout/          # 布局组件
│   │   └── ui/              # UI 组件
│   └── lib/                 # 工具库
│       ├── api.ts           # API 客户端
│       ├── types.ts         # 类型定义
│       └── utils.ts         # 工具函数
├── public/                  # 静态资源
└── package.json
```

## API 兼容性

本 UI 完全兼容 AutoCoder Memory API v2，支持以下接口：

- 项目管理：创建、查询、列表、删除
- 记忆操作：添加、列表、删除（情景/语义）
- 智能搜索：RAG 语义搜索、流式响应
- 系统监控：健康检查、指标获取

## 开发

```bash
# 开发模式
npm run dev

# 构建
npm run build

# 生产模式
npm run start

# 代码检查
npm run lint
```

## License

MIT

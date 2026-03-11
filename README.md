# AgentHub - 下一代 AI Agent 集成平台

<p align="center">
  <img src="https://img.shields.io/badge/Version-1.0.0--Alpha-blue" alt="Version">
  <img src="https://img.shields.io/badge/License-MIT-green" alt="License">
  <img src="https://img.shields.io/badge/Framework-Tauri%202.0-6b8cff" alt="Framework">
  <img src="https://img.shields.io/badge/React-18+-61dafb" alt="React">
</p>

---

## 📌 项目简介

AgentHub 是一个开源的下一代 AI Agent 集成平台，旨在替代 OpenClaude，实现「全集成、自动化、零门槛」的目标。

### 🎯 核心愿景

消除 AI 工具与用户之间的「技术壁垒」。用户不再需要关注运行环境（Node/Python/Docker），只需关注任务本身。通过「静默执行层」和「自适应技能引擎」，让 Agent 像系统原生应用一样流畅。

### 🚀 在线演示

**[🌐 AgentHub 演示网站](https://pny5qv4bnczp.space.minimax.io)**

> 注意：演示为静态展示版，完整功能需本地运行后端服务。

---

## ✨ 核心特性

| 特性 | 描述 |
|------|------|
| � Sandbox 零依赖运行 | 内置隔离沙箱，无需配置 Node/Python/Docker 环境 |
| ⚡ JIT 技能调度 | 根据用户意图自动匹配、下载并静默挂载所需技能 |
| 🔗 统一 MCP 网关 | 全面兼容 Anthropic Model Context Protocol |
| 🎨 Command Bar | 类似 Raycast，支持 Cmd+Space 快速唤起 |
| 📦 技能商店 | 可视化技能管理，支持一键订阅 |
| 🔄 实时同步 | 多设备技能、配置、上下文记忆实时同步 |
| 🌐 P2P 算力分发 | 支持将重型任务调度至局域网其他设备 |
| 🔐 全局凭证保险库 | 一次输入，全平台/全技能通用 |

---

## 🏗️ 技术架构

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
│  React 18 + TypeScript + TailwindCSS + Tauri 2.0          │
├─────────────────────────────────────────────────────────────┤
│                        Backend                              │
│  Node.js (Express + Socket.IO) / Rust (Axum)              │
├─────────────────────────────────────────────────────────────┤
│                    Core Services                             │
│  ┌─────────────┐  ┌────────────┐  ┌────────────────┐     │
│  │   Sandbox   │  │ MCP Gateway│  │  P2P Compute   │     │
│  │  Runtime   │  │            │  │  Distribution   │     │
│  └─────────────┘  └────────────┘  └────────────────┘     │
├─────────────────────────────────────────────────────────────┤
│                        Data                                 │
│           PostgreSQL + Redis + WebSocket                   │
└─────────────────────────────────────────────────────────────┘
```

### 技术栈

| 层级 | 技术 |
|------|------|
| 桌面框架 | Tauri 2.0 (Rust + React) |
| 前端 | React 18 + TypeScript + TailwindCSS |
| 后端 | Node.js (Express) / Rust (Axum) |
| 实时通信 | Socket.IO + WebSocket |
| 数据库 | PostgreSQL |
| 缓存 | Redis |
| 协议 | MCP (Model Context Protocol) |

---

## 📂 项目结构

```
agenthub/
├── src/                          # 前端源码
│   ├── components/               # React 组件
│   ├── contexts/                 # React Context (认证、技能)
│   ├── hooks/                    # 自定义 Hooks
│   ├── lib/                      # API 客户端、WebSocket
│   ├── App.tsx                   # 主应用组件
│   └── main.tsx                  # 入口文件
│
├── backend/
│   ├── node/                     # Node.js 后端
│   │   ├── src/
│   │   │   ├── routes/          # API 路由
│   │   │   ├── services/         # 核心服务
│   │   │   │   ├── skillExecutor.ts    # 技能执行器
│   │   │   │   ├── sandbox.ts          # 沙箱运行时
│   │   │   │   ├── mcpGateway.ts       # MCP 网关
│   │   │   │   └── p2pCompute.ts       # P2P 算力
│   │   │   ├── db/              # 数据库连接
│   │   │   ├── middleware/      # 中间件
│   │   │   └── index.ts         # 入口文件
│   │   └── package.json
│   │
│   ├── supabase/                # Supabase Serverless
│   │   ├── functions/           # Edge Functions
│   │   └── lib/
│   │
│   └── rust/                    # Rust 高性能后端
│       └── src/
│
├── agenthub-desktop/             # Tauri 桌面应用
│   ├── src-tauri/               # Rust 后端
│   │   ├── src/
│   │   ├── Cargo.toml
│   │   └── tauri.conf.json
│   ├── src/                     # 前端源码
│   └── package.json
│
└── README.md                    # 本文件
```

---

## 🚀 快速开始

### 前端演示

```bash
# 克隆项目
git clone https://github.com/your-username/agenthub.git
cd agenthub

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 完整后端服务

```bash
# 1. 进入后端目录
cd backend/node

# 2. 安装依赖
npm install

# 3. 复制环境变量
cp .env.example .env

# 4. 编辑 .env 配置数据库
# DB_HOST=localhost
# DB_PORT=5432
# DB_NAME=agenthub
# DB_USER=postgres
# DB_PASSWORD=postgres
# REDIS_URL=redis://localhost:6379

# 5. 启动后端服务
npm run dev
```

### 桌面应用

```bash
# 进入桌面应用目录
cd agenthub-desktop

# 安装依赖
pnpm install

# 开发模式
pnpm tauri:dev

# 构建生产版本
pnpm tauri:build
```

---

## 📋 PRD 需求对照

| 需求 | 功能 | 状态 |
|------|------|------|
| F01 | 零依赖运行环境（沙箱） | ✅ 完成 |
| F02 | 技能自动调度器 | ✅ 完成 |
| F03 | 统一 MCP 网关 | ✅ 完成 |
| F04 | 灵动命令栏 | ✅ 完成 |
| F05 | 技能商店 | ✅ 完成 |
| F06 | 执行透明化 | ✅ 完成 |
| F07 | P2P 算力分发 | ✅ 完成 |
| F08 | 配置云同步 | ✅ 完成 |

---

## 🛠️ 核心服务详解

### 1. 沙箱运行时 (Sandbox Runtime)

```typescript
// 支持多运行时执行
type RuntimeType = 'node' | 'python' | 'bash' | 'webassembly';

// 执行配置
interface SandboxConfig {
  timeout: number;        // 超时时间 (ms)
  maxMemory: number;       // 最大内存 (MB)
  maxOutputSize: number;   // 最大输出 (bytes)
  allowedPaths: string[];  // 允许访问路径
}

// 使用示例
const result = await executeInSandbox({
  skillId: 'stock-monitor',
  code: 'console.log("Hello World")',
  runtime: 'node',
  input: { symbol: 'AAPL' }
});
```

### 2. MCP 网关

```typescript
// MCP 协议支持
const mcpTools = [
  'web_search',       // 网页搜索
  'stock_price',      // 股票查询
  'git_commit',       // Git 提交
  'pdf_extract',      // PDF 提取
  'figma_export',     // Figma 转代码
  'terminal_exec',     // 终端命令
  'file_read',        // 文件读取
  'file_write',       // 文件写入
];
```

### 3. P2P 算力分发

```typescript
// 提交计算任务
const taskId = await p2pCompute.submitTask({
  type: 'skill_execution',
  priority: 'normal',
  payload: {
    skillId: 'data-analysis',
    input: { dataset: 'large.csv' }
  }
});

// 获取任务状态
const task = p2pCompute.getTaskStatus(taskId);
```

---

## 📊 功能路线图

- [x] **Phase 1 (MVP)**: 基础聊天 + 5 个核心技能
- [x] **Phase 2**: 静默安装逻辑
- [ ] **Phase 3**: 开发者平台（自定义技能包）
- [ ] **Phase 4**: P2P 算力共享完善

---

## 🤝 贡献指南

欢迎提交 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 打开 Pull Request

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 🙏 致谢

- [Tauri](https://tauri.app/) - 桌面应用框架
- [React](https://react.dev/) - UI 库
- [TailwindCSS](https://tailwindcss.com/) - 样式框架
- [Socket.IO](https://socket.io/) - 实时通信
- [Supabase](https://supabase.com/) - Serverless 平台

---

<p align="center">
  <strong>Made with ❤️ by AgentHub Team</strong>
</p>

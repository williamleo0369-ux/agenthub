# AgentHub 后端架构

本文档详细说明 AgentHub 项目的三种后端实现方案。

## 目录

- [方案概览](#方案概览)
- [1. Supabase 后端 (MVP)](#1-supabase-后端-mvp)
  - [快速开始](#supabase-快速开始)
  - [部署 Edge Functions](#部署-edge-functions)
- [2. Node.js 后端 (Express)](#2-nodejs-后端-express)
  - [快速开始](#nodejs-快速开始)
  - [API 端点](#nodejs-api-端点)
- [3. Rust 后端 (Axum)](#3-rust-后端-axum)
  - [快速开始](#rust-快速开始)
  - [API 端点](#rust-api-端点)

---

## 方案概览

| 特性 | Supabase (MVP) | Node.js (Express) | Rust (Axum) |
|------|---------------|-----------------|-------------|
| **延迟** | 中等 | 中等 | 极低 |
| **扩展性** | 高 | 高 | 极高 |
| **开发速度** | 最快 | 快 | 中等 |
| **性能** | 中等 | 良好 | 最佳 |
| **运维复杂度** | 低 | 中等 | 高 |
| **适用场景** | 原型/MVP | 生产环境 | 高性能场景 |

---

## 1. Supabase 后端 (MVP)

基于 Supabase 的 Serverless 架构，适合快速原型开发和小型项目。

### Supabase 快速开始

```bash
# 进入目录
cd backend/supabase

# 安装依赖
npm install

# 登录 Supabase CLI
supabase login

# 初始化本地 Supabase
supabase init

# 启动本地 Supabase
supabase start
```

### 配置环境变量

创建 `.env` 文件:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ENCRYPTION_KEY=your-encryption-key
```

### 部署 Edge Functions

```bash
# 部署所有 Edge Functions
supabase functions deploy auth
supabase functions deploy skills
supabase functions deploy user-skills
supabase functions deploy api-keys
```

### API 端点

| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/auth/v1/signup` | 用户注册 |
| POST | `/auth/v1/token` | 用户登录 |
| GET | `/rest/v1/skills` | 获取技能列表 |
| POST | `/functions/v1/user-skills` | 安装技能 |
| POST | `/functions/v1/api-keys` | 管理 API Keys |

---

## 2. Node.js 后端 (Express)

基于 Express + Socket.IO 的传统服务器架构，适合需要实时功能的生产环境。

### Node.js 快速开始

```bash
# 进入目录
cd backend/node

# 安装依赖
npm install

# 复制环境变量配置
cp .env.example .env

# 编辑 .env 文件，配置数据库和 Redis 连接

# 启动开发服务器
npm run dev
```

### 配置环境变量

编辑 `.env` 文件:

```env
PORT=3001
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=agenthub
DB_USER=postgres
DB_PASSWORD=postgres

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-key
JWT_EXPIRES_IN=7d

# Encryption
ENCRYPTION_KEY=your-encryption-key

# Client URL (CORS)
CLIENT_URL=http://localhost:5173
```

### Node.js API 端点

#### 认证
| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| GET | `/api/auth/me` | 获取当前用户 |

#### 技能管理
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/skills` | 获取技能列表 |
| GET | `/api/skills/:id` | 获取技能详情 |
| POST | `/api/skills` | 创建技能 (管理员) |

#### 用户技能
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/user-skills` | 获取已安装技能 |
| POST | `/api/user-skills` | 安装技能 |
| PUT | `/api/user-skills/:skillId` | 更新技能状态 |
| DELETE | `/api/user-skills/:skillId` | 卸载技能 |

#### API Keys
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/keys` | 获取 API Keys 列表 |
| POST | `/api/keys` | 保存 API Key |
| GET | `/api/keys/:service` | 获取特定 API Key |
| DELETE | `/api/keys/:service` | 删除 API Key |

#### 同步
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/sync` | 获取同步数据 |
| POST | `/api/sync` | 同步用户数据 |
| POST | `/api/sync/usage` | 记录使用统计 |

### WebSocket 事件

```javascript
// 连接
io.on('connection', (socket) => {
  // 加入用户房间
  socket.on('join-room', (userId) => {
    socket.join(`user:${userId}`)
  })

  // 技能更新通知
  socket.on('skill-update', (data) => {
    io.to(`user:${data.userId}`).emit('skill-update', data)
  })
})
```

---

## 3. Rust 后端 (Axum)

基于 Axum + Tokio 的高性能异步架构，适合对性能有极高要求的生产环境。

### Rust 快速开始

```bash
# 进入目录
cd backend/rust

# 复制环境变量配置
cp .env.example .env

# 编辑 .env 文件，配置数据库和 Redis 连接

# 构建项目
cargo build --release

# 运行服务器
cargo run --release
```

### 配置环境变量

编辑 `.env` 文件:

```env
PORT=3002
DATABASE_URL=postgres://postgres:postgres@localhost:5432/agenthub
REDIS_URL=redis://localhost:6379
JWT_SECRET=your-super-secret-key
ENCRYPTION_KEY=your-encryption-key
```

### Rust API 端点

#### 认证
| 方法 | 端点 | 描述 |
|------|------|------|
| POST | `/api/auth/register` | 用户注册 |
| POST | `/api/auth/login` | 用户登录 |
| GET | `/api/auth/me` | 获取当前用户 |

#### 技能管理
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/skills` | 获取技能列表 |
| GET | `/api/skills/:id` | 获取技能详情 |

#### 用户技能
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/user-skills` | 获取已安装技能 |
| POST | `/api/user-skills` | 安装技能 |
| PUT | `/api/user-skills/:skillId` | 更新技能状态 |
| DELETE | `/api/user-skills/:skillId` | 卸载技能 |

#### API Keys
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/keys` | 获取 API Keys 列表 |
| POST | `/api/keys` | 保存 API Key |
| GET | `/api/keys/:service` | 获取特定 API Key |
| DELETE | `/api/keys/:service` | 删除 API Key |

#### 同步
| 方法 | 端点 | 描述 |
|------|------|------|
| GET | `/api/sync` | 获取同步数据 |
| POST | `/api/sync` | 同步用户数据 |
| POST | `/api/sync/usage` | 记录使用统计 |

---

## 部署建议

### 开发环境
1. 使用 Supabase 本地环境或 Node.js 后端
2. 使用 Docker Compose 运行 PostgreSQL 和 Redis

### 生产环境

#### 小型项目 (用户 < 1000)
- Supabase (Serverless)

#### 中型项目 (用户 1000 - 100,000)
- Node.js + PM2 集群
- 使用云数据库 (如 Supabase Database 或 AWS RDS)

#### 大型项目 (用户 > 100,000)
- Rust 微服务集群
- 使用分布式数据库和缓存
- CDN + 负载均衡

---

## 技术栈对比

### 性能基准测试 (预估)

| 方案 | 并发请求/秒 | 平均延迟 | 内存占用 |
|------|------------|---------|---------|
| Supabase | ~500 | ~100ms | 0 (Serverless) |
| Node.js | ~5,000 | ~20ms | ~100MB |
| Rust | ~50,000 | ~5ms | ~20MB |

---

## 安全考虑

1. **JWT Token**: 所有实现都使用 JWT 进行身份验证
2. **API Key 加密**: 使用 AES-256-CBC 加密用户 API Keys
3. **密码哈希**: 使用 bcrypt 进行密码加密
4. **RLS 策略**: Supabase 使用 Row Level Security

---

## 许可证

MIT License

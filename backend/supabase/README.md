# AgentHub Supabase 配置

## 环境变量

创建 `.env` 文件:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

## 数据库 Schema

在 Supabase SQL Editor 中执行:

```sql
-- 用户表
CREATE TABLE public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255),
  name VARCHAR(100),
  avatar_url TEXT,
  plan VARCHAR(20) DEFAULT 'free',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- API Keys 表 (加密存储)
CREATE TABLE public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  encrypted_key TEXT NOT NULL,
  service VARCHAR(50) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 技能表
CREATE TABLE public.skills (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  description TEXT,
  category VARCHAR(20) NOT NULL,
  requires_auth BOOLEAN DEFAULT FALSE,
  version VARCHAR(20),
  author VARCHAR(100),
  download_url TEXT,
  rating DECIMAL(2,1) DEFAULT 0,
  downloads INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 用户技能关系表
CREATE TABLE public.user_skills (
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id VARCHAR(50) REFERENCES public.skills(id) ON DELETE CASCADE,
  status VARCHAR(20) DEFAULT 'idle',
  memory_usage VARCHAR(20) DEFAULT '0MB',
  is_favorite BOOLEAN DEFAULT FALSE,
  installed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  PRIMARY KEY (user_id, skill_id)
);

-- 技能使用统计
CREATE TABLE public.skill_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  skill_id VARCHAR(50) NOT NULL,
  tokens_used INTEGER DEFAULT 0,
  execution_time INTEGER DEFAULT 0,
  executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 启用 RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_usage ENABLE ROW LEVEL SECURITY;

-- RLS 策略
CREATE POLICY "Users can read own data" ON public.users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own data" ON public.users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Anyone can read skills" ON public.skills
  FOR SELECT USING (true);

CREATE POLICY "Users can manage own skills" ON public.user_skills
  FOR ALL USING (auth.uid() = user_id);
```

## 预设技能数据

```sql
INSERT INTO public.skills (id, name, name_en, description, category, requires_auth, version, author, rating, downloads) VALUES
('git', 'Git助手', 'Git-Commit', '自动分析代码差异并撰写Commit Message', 'dev', true, '1.2.0', 'AgentHub Team', 4.8, 12500),
('search', '网页搜索', 'Brave-Search', '隐私优先的实时网页搜索', 'research', false, '2.0.0', 'AgentHub Team', 4.9, 28500),
('stock', '股票监控', 'Stock-Monitor', '获取实时股市和加密货币数据', 'business', true, '2.1.0', 'AgentHub Team', 4.8, 19800),
('pdf', 'PDF工具箱', 'PDF-Toolkit', '提取PDF文本、表格，支持合并拆分', 'office', false, '1.5.0', 'AgentHub Team', 4.6, 18900),
('figma', 'Figma转代码', 'Figma-to-Code', '将Figma设计稿直接转换为代码', 'design', true, '2.0.0', 'AgentHub Team', 4.9, 22400);
```

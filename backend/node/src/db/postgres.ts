// 数据库连接配置
// 路径: node/src/db/postgres.ts

import { Pool } from 'pg'

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME || 'agenthub',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

export async function initDatabase() {
  // 创建表
  const createTables = `
    -- 用户表
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255),
      avatar_url TEXT,
      plan VARCHAR(50) DEFAULT 'free',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    -- API Keys 表
    CREATE TABLE IF NOT EXISTS api_keys (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      encrypted_key TEXT NOT NULL,
      service VARCHAR(100) NOT NULL,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(user_id, service)
    );

    -- 技能表
    CREATE TABLE IF NOT EXISTS skills (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      name_en VARCHAR(255) NOT NULL,
      description TEXT,
      category VARCHAR(50) NOT NULL,
      requires_auth BOOLEAN DEFAULT false,
      version VARCHAR(50) DEFAULT '1.0.0',
      author VARCHAR(255),
      rating DECIMAL(3,2) DEFAULT 0,
      downloads INTEGER DEFAULT 0,
      icon VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- 用户技能表
    CREATE TABLE IF NOT EXISTS user_skills (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
      status VARCHAR(50) DEFAULT 'idle',
      memory_usage VARCHAR(50) DEFAULT '0MB',
      is_favorite BOOLEAN DEFAULT false,
      installed_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(user_id, skill_id)
    );

    -- 技能使用记录表
    CREATE TABLE IF NOT EXISTS skill_usage (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id) ON DELETE CASCADE,
      skill_id UUID REFERENCES skills(id) ON DELETE CASCADE,
      prompt_tokens INTEGER DEFAULT 0,
      completion_tokens INTEGER DEFAULT 0,
      duration_ms INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    );

    -- 创建索引
    CREATE INDEX IF NOT EXISTS idx_user_skills_user_id ON user_skills(user_id);
    CREATE INDEX IF NOT EXISTS idx_user_skills_skill_id ON user_skills(skill_id);
    CREATE INDEX IF NOT EXISTS idx_skill_usage_user_id ON skill_usage(user_id);
    CREATE INDEX IF NOT EXISTS idx_skills_category ON skills(category);
  `

  try {
    await pool.query(createTables)
    console.log('✅ Database tables created')
  } catch (error) {
    console.error('Error creating tables:', error)
    throw error
  }
}

export const db = {
  query: (text: string, params?: any[]) => pool.query(text, params),
  pool
}

export default db

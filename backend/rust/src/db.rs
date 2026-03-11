// 数据库模块
// 路径: backend/rust/src/db.rs

use sqlx::{postgres::PgPoolOptions, PgPool};
use redis::Client as RedisClient;
use std::time::Duration;

pub async fn create_pool() -> PgPool {
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "postgres://postgres:postgres@localhost:5432/agenthub".to_string());

    PgPoolOptions::new()
        .max_lifetime(Duration::from_secs(30 * 60))
        .max_connections(20)
        .acquire_timeout(Duration::from_secs(10))
        .connect(&database_url)
        .await
        .expect("Failed to create PostgreSQL pool")
}

pub async fn init_database(pool: &PgPool) -> Result<(), sqlx::Error> {
    // 创建表
    sqlx::query(
        r#"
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
        "#,
    )
    .execute(pool)
    .await?;

    tracing::info!("✅ Database tables initialized");
    Ok(())
}

pub async fn create_redis_client() -> RedisClient {
    let redis_url = std::env::var("REDIS_URL")
        .unwrap_or_else(|_| "redis://localhost:6379".to_string());

    RedisClient::open(redis_url).expect("Failed to create Redis client")
}

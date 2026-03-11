// 数据模型
// 路径: backend/rust/src/models.rs

use serde::{Deserialize, Serialize};
use uuid::Uuid;
use chrono::{DateTime, Utc};

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct User {
    pub id: Uuid,
    pub email: String,
    pub password_hash: Option<String>,
    pub name: Option<String>,
    pub avatar_url: Option<String>,
    pub plan: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct ApiKey {
    pub id: Uuid,
    pub user_id: Uuid,
    pub encrypted_key: String,
    pub service: String,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct Skill {
    pub id: Uuid,
    pub name: String,
    pub name_en: String,
    pub description: Option<String>,
    pub category: String,
    pub requires_auth: bool,
    pub version: String,
    pub author: Option<String>,
    pub rating: f64,
    pub downloads: i64,
    pub icon: Option<String>,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct UserSkill {
    pub id: Uuid,
    pub user_id: Uuid,
    pub skill_id: Uuid,
    pub status: String,
    pub memory_usage: String,
    pub is_favorite: bool,
    pub installed_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct UserSkillWithDetails {
    pub id: Uuid,
    pub user_id: Uuid,
    pub skill_id: Uuid,
    pub status: String,
    pub memory_usage: String,
    pub is_favorite: bool,
    pub installed_at: DateTime<Utc>,
    pub name: Option<String>,
    pub name_en: Option<String>,
    pub description: Option<String>,
    pub category: Option<String>,
    pub requires_auth: Option<bool>,
    pub version: Option<String>,
    pub author: Option<String>,
    pub rating: Option<f64>,
    pub icon: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, sqlx::FromRow)]
pub struct SkillUsage {
    pub id: Uuid,
    pub user_id: Uuid,
    pub skill_id: Uuid,
    pub prompt_tokens: i64,
    pub completion_tokens: i64,
    pub duration_ms: i64,
    pub created_at: DateTime<Utc>,
}

// Request/Response DTOs

#[derive(Debug, Deserialize)]
pub struct RegisterRequest {
    pub email: String,
    pub password: String,
    pub name: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct LoginRequest {
    pub email: String,
    pub password: String,
}

#[derive(Debug, Serialize)]
pub struct AuthResponse {
    pub user: UserResponse,
    pub token: String,
}

#[derive(Debug, Serialize)]
pub struct UserResponse {
    pub id: Uuid,
    pub email: String,
    pub name: Option<String>,
    pub avatar_url: Option<String>,
    pub plan: String,
}

#[derive(Debug, Deserialize)]
pub struct CreateSkillRequest {
    pub name: String,
    pub name_en: String,
    pub description: Option<String>,
    pub category: String,
    pub requires_auth: Option<bool>,
    pub version: Option<String>,
    pub author: Option<String>,
    pub icon: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct InstallSkillRequest {
    pub skill_id: Uuid,
    pub status: Option<String>,
    pub is_favorite: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateUserSkillRequest {
    pub status: Option<String>,
    pub is_favorite: Option<bool>,
    pub memory_usage: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct SaveApiKeyRequest {
    pub api_key: String,
    pub service: String,
}

#[derive(Debug, Deserialize)]
pub struct RecordUsageRequest {
    pub skill_id: Uuid,
    pub prompt_tokens: Option<i64>,
    pub completion_tokens: Option<i64>,
    pub duration_ms: Option<i64>,
}

#[derive(Debug, Serialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<ApiError>,
}

#[derive(Debug, Serialize)]
pub struct ApiError {
    pub message: String,
}

impl<T> ApiResponse<T> {
    pub fn success(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    pub fn error(message: String) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(ApiError { message }),
        }
    }
}

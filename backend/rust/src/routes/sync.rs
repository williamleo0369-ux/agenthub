// 同步路由
// 路径: backend/rust/src/routes/sync.rs

use crate::models::*;
use crate::app::State;
use crate::routes::auth::verify_token;
use axum::{
    extract::State as ExtractState,
    http::StatusCode,
    Json,
    extract::Header,
};
use serde::Deserialize;

#[derive(Deserialize)]
struct SyncPayload {
    user_skills: Vec<UserSkillSyncItem>,
}

#[derive(Deserialize)]
struct UserSkillSyncItem {
    skill_id: uuid::Uuid,
    status: Option<String>,
    is_favorite: Option<bool>,
}

pub fn router() -> axum::Router<State> {
    axum::Router::new()
        .route("/api/sync", axum::routing::get(get_sync))
        .route("/api/sync", axum::routing::post(post_sync))
        .route("/api/sync/usage", axum::routing::post(record_usage))
}

fn get_user_id_from_header(headers: &axum::headers::Authorization) -> Result<uuid::Uuid, StatusCode> {
    let token = headers.0 .0;
    let claims = verify_token(token).map_err(|_| StatusCode::UNAUTHORIZED)?;
    uuid::Uuid::parse_str(&claims.sub).map_err(|_| StatusCode::UNAUTHORIZED)
}

async fn get_sync(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    // 尝试从 Redis 获取
    let cache_key = format!("user_skills:{}", user_id);
    if let Ok(Some(cached)) = redis::cmd("GET")
        .arg(&cache_key)
        .query_async::<_, String>(&state.redis)
        .await
    {
        let user_skills: Vec<serde_json::Value> = serde_json::from_str(&cached).unwrap_or_default();
        return Ok(Json(json!({
            "success": true,
            "data": {
                "userSkills": user_skills,
                "source": "cache"
            }
        })));
    }

    // 从数据库获取
    let user_skills = sqlx::query_as::<_, (
        uuid::Uuid, uuid::Uuid, uuid::Uuid, String, String, bool, chrono::DateTime<chrono::Utc>,
        Option<String>, Option<String>, Option<String>
    )>(
        r#"
        SELECT us.id, us.user_id, us.skill_id, us.status, us.memory_usage, us.is_favorite, us.installed_at,
               s.name, s.name_en, s.category
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = $1
        "#
    )
    .bind(user_id)
    .fetch_all(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    let result: Vec<serde_json::Value> = user_skills.iter().map(|us| {
        json!({
            "id": us.0,
            "user_id": us.1,
            "skill_id": us.2,
            "status": us.3,
            "memory_usage": us.4,
            "is_favorite": us.5,
            "installed_at": us.6,
            "name": us.7,
            "name_en": us.8,
            "category": us.9
        })
    }).collect();

    // 缓存到 Redis
    let _ = redis::cmd("SETEX")
        .arg(&cache_key)
        .arg(3600)
        .arg(serde_json::to_string(&result).unwrap_or_default())
        .query_async::<()>(&state.redis)
        .await;

    Ok(Json(json!({
        "success": true,
        "data": {
            "userSkills": result,
            "source": "database"
        }
    })))
}

async fn post_sync(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Json(payload): Json<SyncPayload>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    // 批量 upsert 用户技能
    for us in &payload.user_skills {
        let _ = sqlx::query(
            r#"
            INSERT INTO user_skills (user_id, skill_id, status, is_favorite)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (user_id, skill_id)
            DO UPDATE SET status = $3, is_favorite = $4
            "#
        )
        .bind(user_id)
        .bind(us.skill_id)
        .bind(us.status.as_deref().unwrap_or("active"))
        .bind(us.is_favorite.unwrap_or(false))
        .execute(&state.db)
        .await;
    }

    // 同步到 Redis
    let cache_key = format!("user_skills:{}", user_id);
    let _ = redis::cmd("DEL")
        .arg(&cache_key)
        .query_async::<()>(&state.redis)
        .await;

    Ok(Json(json!({
        "success": true,
        "data": {
            "message": "Sync completed",
            "synced": payload.user_skills.len()
        }
    })))
}

async fn record_usage(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Json(payload): Json<RecordUsageRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    // 记录到数据库
    sqlx::query(
        "INSERT INTO skill_usage (user_id, skill_id, prompt_tokens, completion_tokens, duration_ms) VALUES ($1, $2, $3, $4, $5)"
    )
    .bind(user_id)
    .bind(payload.skill_id)
    .bind(payload.prompt_tokens.unwrap_or(0))
    .bind(payload.completion_tokens.unwrap_or(0))
    .bind(payload.duration_ms.unwrap_or(0))
    .execute(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    // 缓存到 Redis
    let cache_key = format!("skill_usage:{}:{}", user_id, payload.skill_id);
    let current: Option<i64> = redis::cmd("GET")
        .arg(&cache_key)
        .query_async(&state.redis)
        .await
        .ok();

    let new_count = current.unwrap_or(0) + 1;
    let _ = redis::cmd("SETEX")
        .arg(&cache_key)
        .arg(86400)
        .arg(new_count)
        .query_async::<()>(&state.redis)
        .await;

    Ok(Json(json!({
        "success": true,
        "data": { "message": "Usage recorded" }
    })))
}

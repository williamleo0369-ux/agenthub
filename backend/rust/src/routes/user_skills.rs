// 用户技能路由
// 路径: backend/rust/src/routes/user_skills.rs

use crate::models::*;
use crate::app::State;
use crate::routes::auth::verify_token;
use axum::{
    extract::State as ExtractState,
    http::StatusCode,
    Json,
    extract::{Path, Header},
};

pub fn router() -> axum::Router<State> {
    axum::Router::new()
        .route("/api/user-skills", axum::routing::get(list_user_skills))
        .route("/api/user-skills", axum::routing::post(install_skill))
        .route("/api/user-skills/:skillId", axum::routing::put(update_skill))
        .route("/api/user-skills/:skillId", axum::routing::delete(uninstall_skill))
}

fn get_user_id_from_header(headers: &axum::headers::Authorization) -> Result<uuid::Uuid, StatusCode> {
    let token = headers.0 .0;
    let claims = verify_token(token).map_err(|_| StatusCode::UNAUTHORIZED)?;
    uuid::Uuid::parse_str(&claims.sub).map_err(|_| StatusCode::UNAUTHORIZED)
}

async fn list_user_skills(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let user_skills = sqlx::query_as::<_, (
        uuid::Uuid, uuid::Uuid, uuid::Uuid, String, String, bool, chrono::DateTime<chrono::Utc>,
        Option<String>, Option<String>, Option<String>, Option<String>, Option<bool>, Option<String>, Option<String>, Option<f64>, Option<String>
    )>(
        r#"
        SELECT us.id, us.user_id, us.skill_id, us.status, us.memory_usage, us.is_favorite, us.installed_at,
               s.name, s.name_en, s.description, s.category, s.requires_auth, s.version, s.author, s.rating, s.icon
        FROM user_skills us
        JOIN skills s ON us.skill_id = s.id
        WHERE us.user_id = $1
        ORDER BY us.installed_at DESC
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
            "skill": {
                "name": us.7,
                "name_en": us.8,
                "description": us.9,
                "category": us.10,
                "requires_auth": us.11,
                "version": us.12,
                "author": us.13,
                "rating": us.14,
                "icon": us.15
            }
        })
    }).collect();

    Ok(Json(json!({
        "success": true,
        "data": {
            "userSkills": result,
            "total": result.len()
        }
    })))
}

async fn install_skill(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Json(payload): Json<InstallSkillRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    // 检查技能是否存在
    let skill_exists = sqlx::query_as::<_, (uuid::Uuid,)>(
        "SELECT id FROM skills WHERE id = $1"
    )
    .bind(payload.skill_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    if skill_exists.is_none() {
        return Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("Skill not found".to_string())),
        ));
    }

    // 安装或更新技能
    let result = sqlx::query(
        r#"
        INSERT INTO user_skills (user_id, skill_id, status, is_favorite)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (user_id, skill_id)
        DO UPDATE SET status = COALESCE($3, user_skills.status),
                      is_favorite = COALESCE($4, user_skills.is_favorite),
                      installed_at = NOW()
        RETURNING id, user_id, skill_id, status, memory_usage, is_favorite, installed_at
        "#
    )
    .bind(user_id)
    .bind(payload.skill_id)
    .bind(payload.status.as_deref().unwrap_or("active"))
    .bind(payload.is_favorite.unwrap_or(false))
    .fetch_one(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    // 更新下载量
    let _ = sqlx::query("UPDATE skills SET downloads = downloads + 1 WHERE id = $1")
        .bind(payload.skill_id)
        .execute(&state.db)
        .await;

    Ok(Json(json!({
        "success": true,
        "data": {
            "userSkill": {
                "id": result.0,
                "user_id": result.1,
                "skill_id": result.2,
                "status": result.3,
                "memory_usage": result.4,
                "is_favorite": result.5,
                "installed_at": result.6
            }
        }
    })))
}

async fn update_skill(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Path(skill_id): Path<uuid::Uuid>,
    Json(payload): Json<UpdateUserSkillRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let result = sqlx::query(
        r#"
        UPDATE user_skills
        SET status = COALESCE($1, status),
            is_favorite = COALESCE($2, is_favorite),
            memory_usage = COALESCE($3, memory_usage)
        WHERE user_id = $4 AND skill_id = $5
        RETURNING id, user_id, skill_id, status, memory_usage, is_favorite, installed_at
        "#
    )
    .bind(payload.status.as_deref())
    .bind(payload.is_favorite)
    .bind(payload.memory_usage.as_deref())
    .bind(user_id)
    .bind(skill_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    match result {
        Some(r) => Ok(Json(json!({
            "success": true,
            "data": {
                "userSkill": {
                    "id": r.0,
                    "user_id": r.1,
                    "skill_id": r.2,
                    "status": r.3,
                    "memory_usage": r.4,
                    "is_favorite": r.5,
                    "installed_at": r.6
                }
            }
        }))),
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("User skill not found".to_string())),
        )),
    }
}

async fn uninstall_skill(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Path(skill_id): Path<uuid::Uuid>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let result = sqlx::query(
        "DELETE FROM user_skills WHERE user_id = $1 AND skill_id = $2 RETURNING id"
    )
    .bind(user_id)
    .bind(skill_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    match result {
        Some(_) => Ok(Json(json!({
            "success": true,
            "data": { "message": "Skill uninstalled successfully" }
        }))),
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("User skill not found".to_string())),
        )),
    }
}

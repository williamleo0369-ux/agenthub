// 技能路由
// 路径: backend/rust/src/routes/skills.rs

use crate::models::*;
use crate::app::State;
use axum::{
    extract::State as ExtractState,
    http::StatusCode,
    Json,
    extract::Query,
};
use serde::Deserialize;

#[derive(Deserialize)]
pub struct ListQuery {
    pub category: Option<String>,
    pub search: Option<String>,
    pub sort: Option<String>,
}

pub fn router() -> axum::Router<State> {
    axum::Router::new()
        .route("/api/skills", axum::routing::get(list_skills))
        .route("/api/skills/:id", axum::routing::get(get_skill))
}

async fn list_skills(
    State(state): ExtractState<State>,
    Query(query): Query<ListQuery>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let mut sql = "SELECT id, name, name_en, description, category, requires_auth, version, author, rating, downloads, icon, created_at FROM skills WHERE 1=1".to_string();
    let mut params: Vec<Box<dyn sqlx::Encode<'_, sqlx::Postgres> + Send + Sync>> = Vec::new();
    let mut param_idx = 1;

    if let Some(ref cat) = query.category {
        if cat != "all" {
            sql += &format!(" AND category = ${}", param_idx);
            params.push(Box::new(cat.clone()));
            param_idx += 1;
        }
    }

    if let Some(ref search) = query.search {
        sql += &format!(" AND (name ILIKE ${} OR description ILIKE ${})", param_idx, param_idx + 1);
        params.push(Box::new(format!("%{}%", search)));
        params.push(Box::new(format!("%{}%", search)));
        param_idx += 2;
    }

    sql += &match query.sort.as_deref() {
        Some("rating") => " ORDER BY rating DESC",
        Some("downloads") => " ORDER BY downloads DESC",
        Some("name") => " ORDER BY name ASC",
        _ => " ORDER BY created_at DESC",
    };

    let skills = sqlx::query_as::<_, (uuid::Uuid, String, String, Option<String>, String, bool, String, Option<String>, f64, i64, Option<String>, chrono::DateTime<chrono::Utc>)>(&sql)
        .fetch_all(&state.db)
        .await
        .map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiResponse::<()>::error(e.to_string())),
            )
        })?;

    let skills_json: Vec<serde_json::Value> = skills.iter().map(|s| {
        json!({
            "id": s.0,
            "name": s.1,
            "name_en": s.2,
            "description": s.3,
            "category": s.4,
            "requires_auth": s.5,
            "version": s.6,
            "author": s.7,
            "rating": s.8,
            "downloads": s.9,
            "icon": s.10,
            "created_at": s.11
        })
    }).collect();

    Ok(Json(json!({
        "success": true,
        "data": {
            "skills": skills_json,
            "total": skills_json.len()
        }
    })))
}

async fn get_skill(
    State(state): ExtractState<State>,
    axum::extract::Path(id): axum::extract::Path<uuid::Uuid>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let skill = sqlx::query_as::<_, (uuid::Uuid, String, String, Option<String>, String, bool, String, Option<String>, f64, i64, Option<String>, chrono::DateTime<chrono::Utc>)>(
        "SELECT id, name, name_en, description, category, requires_auth, version, author, rating, downloads, icon, created_at FROM skills WHERE id = $1"
    )
    .bind(id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    match skill {
        Some(s) => Ok(Json(json!({
            "success": true,
            "data": {
                "skill": {
                    "id": s.0,
                    "name": s.1,
                    "name_en": s.2,
                    "description": s.3,
                    "category": s.4,
                    "requires_auth": s.5,
                    "version": s.6,
                    "author": s.7,
                    "rating": s.8,
                    "downloads": s.9,
                    "icon": s.10,
                    "created_at": s.11
                }
            }
        }))),
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("Skill not found".to_string())),
        )),
    }
}

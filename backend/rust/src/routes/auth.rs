// 认证路由
// 路径: backend/rust/src/routes/auth.rs

use crate::models::*;
use crate::app::State;
use axum::{
    extract::State as ExtractState,
    http::StatusCode,
    Json,
};
use bcrypt::{hash, verify};
use jsonwebtoken::{encode, decode, Header, Validation, EncodingKey, DecodingKey};
use serde_json::json;

const JWT_SECRET: &[u8] = b"your-secret-key-change-in-production";
const JWT_EXPIRY: i64 = 7 * 24 * 60 * 60; // 7 days

#[derive(Debug, Serialize, Deserialize)]
struct Claims {
    sub: String, // user_id
    exp: i64,
}

pub fn create_token(user_id: &uuid::Uuid) -> Result<String, jsonwebtoken::errors::Error> {
    let expiration = chrono::Utc::now().timestamp() + JWT_EXPIRY;
    let claims = Claims {
        sub: user_id.to_string(),
        exp: expiration,
    };

    encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(JWT_SECRET),
    )
}

pub fn verify_token(token: &str) -> Result<Claims, jsonwebtoken::errors::Error> {
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(JWT_SECRET),
        &Validation::default(),
    ).map(|data| data.claims)
}

pub fn router() -> axum::Router<State> {
    axum::Router::new()
        .route("/api/auth/register", axum::routing::post(register))
        .route("/api/auth/login", axum::routing::post(login))
        .route("/api/auth/me", axum::routing::get(get_me))
}

async fn register(
    State(state): ExtractState<State>,
    Json(payload): Json<RegisterRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    // 检查用户是否已存在
    let existing = sqlx::query_as::<_, (i64,)>(
        "SELECT 1 FROM users WHERE email = $1"
    )
    .bind(&payload.email)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    if existing.is_some() {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ApiResponse::<()>::error("User already exists".to_string())),
        ));
    }

    // 加密密码
    let password_hash = hash(&payload.password, 10)
        .map_err(|e| {
            (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiResponse::<()>::error(e.to_string())),
            )
        })?;

    let name = payload.name.unwrap_or_else(|| payload.email.split('@').next().unwrap_or("user").to_string());

    // 创建用户
    let user = sqlx::query_as::<_, (uuid::Uuid, String, String, String, String)>(
        "INSERT INTO users (email, password_hash, name, plan) VALUES ($1, $2, $3, 'free') RETURNING id, email, name, password_hash, plan"
    )
    .bind(&payload.email)
    .bind(&password_hash)
    .bind(&name)
    .fetch_one(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    // 生成 token
    let token = create_token(&user.0).map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "user": {
                "id": user.0,
                "email": user.1,
                "name": user.2,
                "plan": user.4
            },
            "token": token
        }
    })))
}

async fn login(
    State(state): ExtractState<State>,
    Json(payload): Json<LoginRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    // 查找用户
    let user = sqlx::query_as::<_, (uuid::Uuid, String, String, Option<String>, Option<String>, String)>(
        "SELECT id, email, password_hash, name, avatar_url, plan FROM users WHERE email = $1"
    )
    .bind(&payload.email)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    let user = match user {
        Some(u) => u,
        None => {
            return Err((
                StatusCode::UNAUTHORIZED,
                Json(ApiResponse::<()>::error("Invalid credentials".to_string())),
            ));
        }
    };

    // 验证密码
    let valid = verify(&payload.password, &user.2).map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    if !valid {
        return Err((
            StatusCode::UNAUTHORIZED,
            Json(ApiResponse::<()>::error("Invalid credentials".to_string())),
        ));
    }

    // 生成 token
    let token = create_token(&user.0).map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    Ok(Json(json!({
        "success": true,
        "data": {
            "user": {
                "id": user.0,
                "email": user.1,
                "name": user.3,
                "avatar_url": user.4,
                "plan": user.5
            },
            "token": token
        }
    })))
}

async fn get_me(
    State(state): ExtractState<State>,
    axum::extract::HeaderExtractor(headers): axum::extract::HeaderExtractor<axum::headers::Authorization>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let token = headers.0 .0;

    let claims = verify_token(token).map_err(|_| {
        (
            StatusCode::UNAUTHORIZED,
            Json(ApiResponse::<()>::error("Invalid token".to_string())),
        )
    })?;

    let user_id = uuid::Uuid::parse_str(&claims.sub).map_err(|_| {
        (
            StatusCode::UNAUTHORIZED,
            Json(ApiResponse::<()>::error("Invalid token".to_string())),
        )
    })?;

    let user = sqlx::query_as::<_, (uuid::Uuid, String, Option<String>, Option<String>, String)>(
        "SELECT id, email, name, avatar_url, plan FROM users WHERE id = $1"
    )
    .bind(user_id)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    match user {
        Some(u) => Ok(Json(json!({
            "success": true,
            "data": {
                "user": {
                    "id": u.0,
                    "email": u.1,
                    "name": u.2,
                    "avatar_url": u.3,
                    "plan": u.4
                }
            }
        }))),
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("User not found".to_string())),
        )),
    }
}

// API Keys 路由
// 路径: backend/rust/src/routes/api_keys.rs

use crate::models::*;
use crate::app::State;
use crate::routes::auth::verify_token;
use axum::{
    extract::State as ExtractState,
    http::StatusCode,
    Json,
    extract::{Path, Header},
};
use aes::Aes256Cbc;
use crypto::cipher::{BlockEncrypt, BlockDecrypt};
use rand::Rng;

type Aes = Aes256Cbc;

fn encrypt_key(text: &str) -> Result<String, String> {
    let key = b"your-encryption-key-32bytes!!".to_vec();
    let iv: [u8; 16] = rand::thread_rng().gen();

    let cipher = Aes::new(&key, &iv.into(), crypto::cipher::BLOCK_SIZE);

    let mut input = text.as_bytes().to_vec();
    while input.len() % 16 != 0 {
        input.push(0);
    }

    let mut output = vec![0u8; input.len()];

    for (i, chunk) in input.chunks(16).enumerate() {
        let mut block = [0u8; 16];
        block[..chunk.len()].copy_from_slice(chunk);
        cipher.encrypt_block(&mut block);
        output[i * 16..(i + 1) * 16].copy_from_slice(&block);
    }

    let result = format!("{}:{}", hex::encode(iv), hex::encode(output));
    Ok(result)
}

fn decrypt_key(encrypted: &str) -> Result<String, String> {
    let parts: Vec<&str> = encrypted.split(':').collect();
    if parts.len() != 2 {
        return Err("Invalid encrypted key".to_string());
    }

    let iv = hex::decode(parts[0]).map_err(|e| e.to_string())?;
    let data = hex::decode(parts[1]).map_err(|e| e.to_string())?;

    let key = b"your-encryption-key-32bytes!!".to_vec();

    let cipher = Aes::new(&key, &(iv.as_slice().try_into().map_err(|_| "Invalid IV")?), crypto::cipher::BLOCK_SIZE);

    let mut output = vec![0u8; data.len()];

    for (i, chunk) in data.chunks(16).enumerate() {
        let mut block = [0u8; 16];
        block.copy_from_slice(chunk);
        cipher.decrypt_block(&mut block);
        output[i * 16..(i + 1) * 16].copy_from_slice(&block);
    }

    // 移除 padding
    while let Some(last) = output.last() {
        if *last == 0 {
            output.pop();
        } else {
            break;
        }
    }

    String::from_utf8(output).map_err(|e| e.to_string())
}

pub fn router() -> axum::Router<State> {
    axum::Router::new()
        .route("/api/keys", axum::routing::get(list_keys))
        .route("/api/keys", axum::routing::post(save_key))
        .route("/api/keys/:service", axum::routing::get(get_key))
        .route("/api/keys/:service", axum::routing::delete(delete_key))
}

fn get_user_id_from_header(headers: &axum::headers::Authorization) -> Result<uuid::Uuid, StatusCode> {
    let token = headers.0 .0;
    let claims = verify_token(token).map_err(|_| StatusCode::UNAUTHORIZED)?;
    uuid::Uuid::parse_str(&claims.sub).map_err(|_| StatusCode::UNAUTHORIZED)
}

async fn list_keys(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let keys = sqlx::query_as::<_, (String, chrono::DateTime<chrono::Utc>)>(
        "SELECT service, created_at FROM api_keys WHERE user_id = $1"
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

    let result: Vec<serde_json::Value> = keys.iter().map(|k| {
        json!({
            "service": k.0,
            "created_at": k.1
        })
    }).collect();

    Ok(Json(json!({
        "success": true,
        "data": { "keys": result }
    })))
}

async fn save_key(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Json(payload): Json<SaveApiKeyRequest>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let encrypted_key = encrypt_key(&payload.api_key).map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e)),
        )
    })?;

    let _ = sqlx::query(
        "INSERT INTO api_keys (user_id, encrypted_key, service) VALUES ($1, $2, $3) ON CONFLICT (user_id, service) DO UPDATE SET encrypted_key = $2, created_at = NOW()"
    )
    .bind(user_id)
    .bind(&encrypted_key)
    .bind(&payload.service)
    .execute(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    Ok(Json(json!({
        "success": true,
        "data": { "service": payload.service }
    })))
}

async fn get_key(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Path(service): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let result = sqlx::query_as::<_, (String, String)>(
        "SELECT service, encrypted_key FROM api_keys WHERE user_id = $1 AND service = $2"
    )
    .bind(user_id)
    .bind(&service)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| {
        (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(ApiResponse::<()>::error(e.to_string())),
        )
    })?;

    match result {
        Some(r) => {
            let decrypted = decrypt_key(&r.1).map_err(|e| {
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    Json(ApiResponse::<()>::error(e)),
                )
            })?;

            Ok(Json(json!({
                "success": true,
                "data": {
                    "service": r.0,
                    "api_key": decrypted
                }
            })))
        },
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("API key not found".to_string())),
        )),
    }
}

async fn delete_key(
    State(state): ExtractState<State>,
    Header(headers): Header<axum::headers::Authorization>,
    Path(service): Path<String>,
) -> Result<Json<serde_json::Value>, (StatusCode, Json<serde_json::Value>)> {
    let user_id = get_user_id_from_header(&headers)?;

    let result = sqlx::query(
        "DELETE FROM api_keys WHERE user_id = $1 AND service = $2 RETURNING id"
    )
    .bind(user_id)
    .bind(&service)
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
            "data": { "message": "API key deleted successfully" }
        }))),
        None => Err((
            StatusCode::NOT_FOUND,
            Json(ApiResponse::<()>::error("API key not found".to_string())),
        )),
    }
}

// 健康检查处理器
// 路径: backend/rust/src/handlers/health.rs

use axum::{http::StatusCode, Json};
use serde_json::json;

pub async fn health_check() -> (StatusCode, Json<serde_json::Value>) {
    (
        StatusCode::OK,
        Json(json!({
            "status": "ok",
            "timestamp": chrono::Utc::now().to_rfc3339(),
            "service": "AgentHub Rust Backend"
        })),
    )
}

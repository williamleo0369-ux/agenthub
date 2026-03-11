// 自定义中间件
// 路径: backend/rust/src/middleware.rs

use crate::app::State;
use axum::{
    extract::Request,
    middleware::Next,
    response::Response,
};
use std::time::Instant;

pub async fn request_logger(
    State(_state): State,
    request: Request,
    next: Next,
) -> Response {
    let method = request.method().clone();
    let uri = request.uri().clone();
    let start = Instant::now();

    tracing::info!("→ {} {}", method, uri);

    let response = next.run(request).await;

    let duration = start.elapsed();
    let status = response.status();

    tracing::info!("← {} {} {} ({:?})", method, uri, status, duration);

    response
}

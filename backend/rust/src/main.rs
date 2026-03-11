// AgentHub Rust Backend - Main Entry Point
// 路径: backend/rust/src/main.rs

use axum::{Router, middleware};
use std::net::SocketAddr;
use tower_http::cors::{CorsLayer, Any};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

mod db;
mod handlers;
mod middleware as app_middleware;
mod models;
mod routes;
mod utils;

#[tokio::main]
async fn main() {
    // 初始化日志
    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "agenthub_rust=debug,tower_http=debug".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    tracing::info!("🚀 Starting AgentHub Rust Backend...");

    // 初始化数据库连接池
    let pool = db::create_pool().await;
    tracing::info!("✅ Database pool created");

    // 初始化 Redis 连接
    let redis_client = db::create_redis_client().await;
    tracing::info!("✅ Redis client created");

    // 构建应用状态
    let state = app::State {
        db: pool.clone(),
        redis: redis_client.clone(),
    };

    // CORS 配置
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    // 构建路由
    let app = Router::new()
        .merge(routes::auth::router())
        .merge(routes::skills::router())
        .merge(routes::user_skills::router())
        .merge(routes::api_keys::router())
        .merge(routes::sync::router())
        .route("/health", axum::routing::get(handlers::health::health_check))
        .layer(cors)
        .layer(middleware::from_fn_with_state(
            state.clone(),
            app_middleware::request_logger,
        ))
        .with_state(state);

    // 获取端口
    let port = std::env::var("PORT")
        .unwrap_or_else(|_| "3002".to_string())
        .parse::<u16>()
        .unwrap_or(3002);

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    tracing::info!("📡 Server listening on http://{}", addr);

    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}

// 应用状态
mod app {
    use sqlx::PgPool;
    use redis::Client as RedisClient;

    #[derive(Clone)]
    pub struct State {
        pub db: PgPool,
        pub redis: RedisClient,
    }
}

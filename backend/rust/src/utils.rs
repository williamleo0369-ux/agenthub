// 工具函数
// 路径: backend/rust/src/utils.rs

pub fn init_env() {
    dotenv::dotenv().ok();
}

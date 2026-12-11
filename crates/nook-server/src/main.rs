use axum::{
    extract::{Path, Query, Request, State},
    http::{header, HeaderValue, Method, StatusCode},
    middleware::{self, Next},
    response::{IntoResponse, Response},
    routing::{get, put},
    Json, Router,
};
use subtle::ConstantTimeEq;
use tower_http::cors::CorsLayer;
use tower_http::services::{ServeDir, ServeFile};
use nook_core::rusqlite::Connection;
use nook_core::{notes, AppError, Note};
use serde::Deserialize;
use std::sync::{Arc, Mutex};

type Db = Arc<Mutex<Connection>>;

// AppError를 HTTP 응답으로 바꾸는 래퍼
struct ApiError(AppError);

impl From<AppError> for ApiError {
    fn from(e: AppError) -> Self {
        Self(e)
    }
}

impl IntoResponse for ApiError {
    fn into_response(self) -> Response {
        let status = match self.0 {
            AppError::NotFound(_) => StatusCode::NOT_FOUND,
            _ => StatusCode::INTERNAL_SERVER_ERROR,
        };
        (status, self.0.to_string()).into_response()
    }
}

type ApiResult<T> = Result<Json<T>, ApiError>;

#[derive(Deserialize)]
struct UpdateBody {
    title: String,
    content: String,
}

#[derive(Deserialize)]
struct SearchParams {
    q: String,
}

async fn list(State(db): State<Db>) -> ApiResult<Vec<Note>> {
    let db = db.lock().map_err(|_| AppError::Lock)?;
    Ok(Json(notes::list(&db)?))
}

async fn create(State(db): State<Db>) -> ApiResult<Note> {
    let db = db.lock().map_err(|_| AppError::Lock)?;
    Ok(Json(notes::create(&db)?))
}

async fn update(
    State(db): State<Db>,
    Path(id): Path<i64>,
    Json(b): Json<UpdateBody>,
) -> Result<StatusCode, ApiError> {
    let db = db.lock().map_err(|_| AppError::Lock)?;
    notes::update(&db, id, &b.title, &b.content)?;
    Ok(StatusCode::NO_CONTENT)
}

async fn remove(State(db): State<Db>, Path(id): Path<i64>) -> Result<StatusCode, ApiError> {
    let db = db.lock().map_err(|_| AppError::Lock)?;
    notes::delete(&db, id)?;
    Ok(StatusCode::NO_CONTENT)
}

async fn search(
    State(db): State<Db>,
    Query(p): Query<SearchParams>,
) -> ApiResult<Vec<Note>> {
    let db = db.lock().map_err(|_| AppError::Lock)?;
    Ok(Json(notes::search(&db, &p.q)?))
}

async fn auth(State(token): State<Arc<String>>, req: Request, next: Next) -> Response {
    let ok = req
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|v| v.to_str().ok())
        .and_then(|v| v.strip_prefix("Bearer "))
        .map(|t| bool::from(t.as_bytes().ct_eq(token.as_bytes())))
        .unwrap_or(false);

    if ok {
        next.run(req).await
    } else {
        StatusCode::UNAUTHORIZED.into_response()
    }
}

#[tokio::main]
async fn main() {
    let path = std::env::var("NOOK_DB").unwrap_or_else(|_| "data/nook.db".into());
    let db_path = std::path::Path::new(&path);
    if let Some(parent) = db_path.parent().filter(|p| !p.as_os_str().is_empty()) {
        std::fs::create_dir_all(parent).expect("DB 디렉터리 생성 실패");
    }
    let token = std::env::var("NOOK_TOKEN").expect("NOOK_TOKEN을 지정하세요");
    assert!(token.len() >= 16, "NOOK_TOKEN은 16자 이상이어야 합니다");
    let addr = std::env::var("NOOK_ADDR").unwrap_or_else(|_| match std::env::var("PORT") {
        Ok(port) => format!("0.0.0.0:{port}"),
        Err(_) => "127.0.0.1:8080".into(),
    });
    let conn = nook_core::db::init(std::path::Path::new(&path)).expect("db init failed");
    let db: Db = Arc::new(Mutex::new(conn));

    // API만 인증 대상 (정적 화면 파일은 공개)
    let api = Router::new()
        .route("/api/notes", get(list).post(create))
        .route("/api/notes/{id}", put(update).delete(remove))
        .route("/api/search", get(search))
        .layer(middleware::from_fn_with_state(Arc::new(token), auth));

    let dist = std::env::var("NOOK_DIST").unwrap_or_else(|_| "dist".to_string());
    let index = format!("{dist}/index.html");

    // 앱(Tauri) 화면의 출처만 허용. 쉼표로 구분해 환경변수로 추가 가능
    let mut origins: Vec<HeaderValue> = [
        "tauri://localhost",        // macOS/Linux 앱
        "http://tauri.localhost",   // Windows 앱
        "http://localhost:1420",    // 개발
    ]
    .iter()
    .map(|s| HeaderValue::from_static(s))
    .collect();
    if let Ok(extra) = std::env::var("NOOK_ORIGINS") {
        origins.extend(extra.split(',').filter_map(|s| s.trim().parse().ok()));
    }
    let cors = CorsLayer::new()
        .allow_origin(origins)
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION]);

    let app = Router::new()
        .merge(api)
        .fallback_service(ServeDir::new(&dist).fallback(ServeFile::new(index)))
        .with_state(db)
        .layer(cors); // 가장 바깥: 인증 헤더가 없는 preflight(OPTIONS)에 먼저 응답해야 함

    let listener = tokio::net::TcpListener::bind(&addr).await.expect("bind failed");
    println!("DB: {path}\nlistening on http://{addr}");
    axum::serve(listener, app).await.unwrap();
}
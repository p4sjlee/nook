pub mod db;
pub mod error;
pub mod notes;

pub use error::{AppError, Result};
pub use notes::Note;

// 사용하는 쪽이 같은 버전의 rusqlite 타입을 쓰도록 재공개
pub use rusqlite;
use crate::error::{AppError, Result};
use rusqlite::{params, Connection, Row};
use serde::Serialize;

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Note {
    pub id: i64,
    pub title: String,
    pub content: String,
    pub created_at: i64,
    pub updated_at: i64,
}

fn row_to_note(r: &Row) -> rusqlite::Result<Note> {
    Ok(Note {
        id: r.get(0)?,
        title: r.get(1)?,
        content: r.get(2)?,
        created_at: r.get(3)?,
        updated_at: r.get(4)?,
    })
}

const COLS: &str = "id, title, content, created_at, updated_at";

pub fn create(db: &Connection) -> Result<Note> {
    db.execute("INSERT INTO notes (title, content) VALUES ('', '')", [])?;
    let id = db.last_insert_rowid();
    Ok(db.query_row(
        &format!("SELECT {COLS} FROM notes WHERE id = ?1"),
        [id],
        row_to_note,
    )?)
}

pub fn list(db: &Connection) -> Result<Vec<Note>> {
    let mut stmt = db.prepare(&format!(
        "SELECT {COLS} FROM notes ORDER BY updated_at DESC"
    ))?;
    let notes = stmt
        .query_map([], row_to_note)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(notes)
}

pub fn update(db: &Connection, id: i64, title: &str, content: &str) -> Result<()> {
    let n = db.execute(
        "UPDATE notes SET title = ?1, content = ?2, updated_at = strftime('%s','now') WHERE id = ?3",
        params![title, content, id],
    )?;
    if n == 0 {
        return Err(AppError::NotFound(id));
    }
    Ok(())
}

pub fn delete(db: &Connection, id: i64) -> Result<()> {
    db.execute("DELETE FROM notes WHERE id = ?1", [id])?;
    Ok(())
}

pub fn search(db: &Connection, query: &str) -> Result<Vec<Note>> {
    // 사용자 입력을 FTS 문법 오류 없이 쓰기 위해 단어마다 따옴표 + 접두사 검색 처리
    let fts_query = query
        .split_whitespace()
        .map(|w| format!("\"{}\"*", w.replace('"', "\"\"")))
        .collect::<Vec<_>>()
        .join(" ");
    if fts_query.is_empty() {
        return Ok(vec![]);
    }

    let mut stmt = db.prepare(
        "SELECT n.id, n.title, n.content, n.created_at, n.updated_at
         FROM notes_fts f JOIN notes n ON n.id = f.rowid
         WHERE notes_fts MATCH ?1 ORDER BY rank",
    )?;
    let notes = stmt
        .query_map([fts_query], row_to_note)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(notes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::db::init_schema;

    fn mem_db() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        init_schema(&conn).unwrap();
        conn
    }

    #[test]
    fn create_update_search_delete() {
        let db = mem_db();
        let note = create(&db).unwrap();
        update(&db, note.id, "Hello", "rust sqlite note").unwrap();

        assert_eq!(list(&db).unwrap().len(), 1);
        assert_eq!(search(&db, "sqli").unwrap().len(), 1); // 접두사 검색
        assert!(search(&db, "nothing").unwrap().is_empty());

        delete(&db, note.id).unwrap();
        assert!(list(&db).unwrap().is_empty());
    }

    #[test]
    fn update_missing_note_is_not_found() {
        let db = mem_db();
        assert!(matches!(update(&db, 999, "", ""), Err(AppError::NotFound(999))));
    }
}
# Nook

> A cozy, local-first markdown notes app.

![screenshot](docs/screenshot.png)

## Features

- 마크다운 편집 + 실시간 미리보기
- SQLite FTS5 기반 전문 검색
- 자동 저장
- 100% 로컬 저장 (네트워크 사용 없음)

## Tech Stack

React · TypeScript · Tailwind CSS · Tauri 2 · Rust · SQLite (rusqlite)

## Architecture

(React ↔ Tauri commands ↔ Rust services ↔ SQLite 다이어그램)

## Why Tauri + Rust?

(번들 크기, 메모리 사용량, 로컬 우선 설계 등)

## Development

npm install
npm run tauri dev

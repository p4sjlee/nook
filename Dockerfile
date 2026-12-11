# 1. 프론트엔드 빌드 (dist 폴더 생성)
FROM node:22-slim AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# 2. Rust 서버 빌드
FROM rust:1.98-slim AS backend
WORKDIR /app
COPY . .
RUN cargo build --release --package nook-server

# 3. 최종 실행 이미지
FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=backend /app/target/release/nook-server /app/nook-server
COPY --from=frontend /app/dist /app/dist
CMD ["/app/nook-server"]
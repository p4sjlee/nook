# Nook

Tauri v2와 Rust(Axum)로 만든 로컬 우선 마크다운 노트 앱이자 웹 서비스입니다.  
데스크톱 앱(`nook`)과 웹/API 서버(`nook-server`)가 하나의 Cargo 워크스페이스로 구성되어 있으며, SQLite를 저장소로 사용합니다.

## 프로젝트 구조

```text
nook/
├── Cargo.toml                 # Cargo workspace 정의
├── src/                       # 프론트엔드 (Vite + TypeScript)
│   └── api/httpApi.ts         # 웹/Tauri 겸용 API 클라이언트
├── src-tauri/                 # Tauri v2 데스크톱 앱 (`nook`)
├── crates/
│   ├── nook-core/             # 도메인 로직 및 SQLite(`rusqlite`) 저장소
│   └── nook-server/           # Axum 웹 및 REST API 서버 (`nook-server`)
└── Dockerfile                 # 프론트엔드 + nook-server 멀티스테이지 빌드
```

## 주요 기능 및 API

`nook-server`는 정적 프론트엔드(`dist/`)를 서빙하고, `/api/*` 경로에 대해 Bearer 토큰(`NOOK_TOKEN`) 인증을 적용합니다.

| 메서드   | 경로                | 설명                |
| :------- | :------------------ | :------------------ |
| `GET`    | `/api/notes`        | 노트 목록 조회      |
| `POST`   | `/api/notes`        | 새 노트 생성        |
| `PUT`    | `/api/notes/{id}`   | 노트 제목·내용 수정 |
| `DELETE` | `/api/notes/{id}`   | 노트 삭제           |
| `GET`    | `/api/search?q=...` | 노트 검색           |

## 환경변수

| 변수명         | 필수 여부 | 기본값           | 설명                                                              |
| :------------- | :-------- | :--------------- | :---------------------------------------------------------------- |
| `NOOK_DB`      | 필수      | -                | SQLite DB 파일 경로 (예: `./data/nook.db`, `/data/nook.db`)       |
| `NOOK_TOKEN`   | 필수      | -                | API 인증용 Bearer 토큰 (**16자 이상**)                            |
| `NOOK_ADDR`    | 선택      | `127.0.0.1:3000` | 서버 바인딩 주소 (미지정 시 `PORT`가 있으면 `0.0.0.0:$PORT` 사용) |
| `NOOK_DIST`    | 선택      | `dist`           | 정적 프론트엔드 빌드 경로                                         |
| `NOOK_ORIGINS` | 선택      | -                | 추가로 허용할 CORS 출처(쉼표로 구분)                              |
| `VITE_API_URL` | 선택      | -                | Tauri/개발 모드에서 연결할 서버 URL 오버라이드                    |

## 로컬 실행

### 1. Tauri 데스크톱 앱 실행

```bash
# 개발 모드 실행 (Vite dev 서버 + Tauri 앱)
npm run tauri dev

# 릴리즈 빌드
npm run tauri build
```

- `src/api/httpApi.ts` 설정에 따라 앱은 기본 서버 주소로 연결되며, 다른 서버를 사용하려면 `VITE_API_URL`을 지정해 실행하거나 앱 내 연결 설정에서 서버 주소와 토큰을 저장합니다.

### 2. 로컬 웹 서버(`nook-server`) 실행

```bash
# 프론트엔드 빌드 (웹 브라우저 접속 시 필요)
npm run build

# 서버 실행
mkdir -p data
NOOK_DB=./data/nook.db \
NOOK_TOKEN=your-secret-token-16chars \
NOOK_ADDR=127.0.0.1:8080 \
cargo run -p nook-server
```

실행 후 브라우저에서 `http://127.0.0.1:8080`으로 접속합니다.

## Docker 실행 및 Railway 배포

### Docker 로컬 빌드 및 실행

```bash
docker build -t nook-server .

docker run --rm -p 8080:8080 \
  -e NOOK_ADDR=0.0.0.0:8080 \
  -e NOOK_DB=/data/nook.db \
  -e NOOK_TOKEN=your-secret-token-16chars \
  -v $(pwd)/local-data:/data \
  nook-server
```

### Railway 배포 요약

1. GitHub 저장소를 연결하면 루트의 `Dockerfile`이 자동으로 감지되어 프론트엔드(`dist/`)와 `nook-server`를 빌드합니다.
2. 영구 볼륨(Volume)을 추가하고 **Mount Path**를 `/data`로 설정합니다.
3. **Variables** 탭에 필수 환경변수를 등록합니다.
   - `NOOK_DB=/data/nook.db`
   - `NOOK_TOKEN=<16자 이상 토큰>`
   - `NOOK_ADDR=0.0.0.0:8080`
4. **Settings → Networking → Public Networking**에서 **Generate Domain**으로 도메인을 발급받고, 타겟 포트를 `8080`으로 맞춥니다.

# Context Hub Backend

Context Hub의 백엔드 API 서버입니다. FastAPI 기반으로 구축되었으며, Supabase를 데이터베이스 및 스토리지로 사용합니다.

## 🚀 빠른 시작

### 1. 환경 설정

```bash
# 프로젝트 디렉토리로 이동
cd apps/backend

# 환경 변수 파일 생성
cp env.example .env

# .env 파일을 편집하여 Supabase 설정 추가
```

### 2. Supabase 프로젝트 설정

1. [Supabase Dashboard](https://supabase.com/dashboard)에서 새 프로젝트 생성
2. 프로젝트 URL과 API 키를 `.env` 파일에 설정
3. 데이터베이스 스키마 생성:

```bash
# SQL 스크립트 실행 (Supabase SQL Editor에서)
cat sql/schema.sql
```

### 3. 의존성 설치

```bash
# uv를 사용한 의존성 설치
uv sync

# 또는 pip 사용
pip install -r requirements.txt
```

### 4. 서버 실행

```bash
# 개발 서버 실행
uv run uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

## 📁 프로젝트 구조

```
apps/backend/
├── app/
│   ├── api/              # API 라우터
│   ├── core/             # 핵심 설정
│   ├── crud/             # 데이터베이스 CRUD 작업
│   ├── models/           # Pydantic 모델
│   ├── services/         # 비즈니스 로직
│   └── utils/            # 유틸리티 함수
├── docs/                 # 문서
├── scripts/              # 설정 스크립트
├── sql/                  # 데이터베이스 스키마
└── tests/                # 테스트
```

## 🗄️ 데이터베이스 스키마

### 주요 테이블

- **documents**: 문서 메타데이터 및 내용
- **contexts**: MCP 컨텍스트 정보
- **audit_logs**: 감사 로그
- **document_embeddings**: 문서 임베딩 (벡터 검색용)

### 스키마 생성

```bash
# Supabase SQL Editor에서 실행
cat sql/schema.sql
```

### 마이그레이션: 임베딩 상태 컬럼/값 정규화

임베딩 비동기 처리/상태 추적 도입 버전부터는 다음 스크립트를 실행하세요.

```sql
-- Supabase SQL Editor 또는 psql에서 실행
-- 파일 경로: apps/backend/scripts/add_embedding_columns.sql
ALTER TABLE contexts
  ADD COLUMN IF NOT EXISTS embedding_status TEXT NOT NULL DEFAULT 'processing',
  ADD COLUMN IF NOT EXISTS embedding_error TEXT NULL,
  ADD COLUMN IF NOT EXISTS last_embedded_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS embedding_attempts INTEGER NOT NULL DEFAULT 0;
```

## 🔧 설정 스크립트

### Storage 버킷 설정

```bash
# Storage 버킷 생성 및 설정
python scripts/setup_storage.py
```

### 데이터베이스 테스트

```bash
# 데이터베이스 연결 및 스키마 테스트
python scripts/test_database.py
```

## 📊 API 문서

서버 실행 후 다음 URL에서 API 문서를 확인할 수 있습니다:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 🔒 보안 설정

### Row Level Security (RLS)

초기 설정에서는 모든 사용자에게 읽기/쓰기 권한을 부여합니다. 프로덕션 환경에서는 적절한 RLS 정책을 설정해야 합니다.

### 환경 변수

필수 환경 변수:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
DATABASE_URL=postgresql://postgres:password@host:5432/postgres
SECRET_KEY=your-secret-key
STORAGE_BUCKET=documents
```

## 🧪 테스트

```bash
# 전체 테스트 실행
pytest

# 특정 테스트 실행
pytest tests/test_documents.py
```

## 📝 개발 가이드

### 새 API 엔드포인트 추가

1. `app/api/v1/` 디렉토리에 새 라우터 파일 생성
2. `app/main.py`에 라우터 등록
3. 필요한 CRUD 작업 및 서비스 로직 구현

### 새 모델 추가

1. `app/models/` 디렉토리에 새 모델 파일 생성
2. Pydantic 모델 정의
3. `app/models/__init__.py`에 export 추가

## 🚨 문제 해결

### 일반적인 문제

1. **환경 변수 오류**: `.env` 파일이 올바르게 설정되었는지 확인
2. **데이터베이스 연결 실패**: Supabase 프로젝트 설정 확인
3. **Storage 접근 오류**: Storage 버킷 및 정책 설정 확인

### 로그 확인

```bash
# 서버 로그 확인
uvicorn app.main:app --log-level debug
```

### docker build

```bash
docker build -t context-hub-backend .
docker build -t harbor.dev.trb.com/library/context-hub-backend .
docker push harbor.dev.trb.com/library/context-hub-backend
```

## 📚 추가 문서

- [Supabase 설정 가이드](docs/supabase-setup.md)
- [API 개발 가이드](docs/api-development.md)
- [데이터베이스 설계 문서](docs/database-design.md) 
또한 기존 값들을 3단계(processing|success|failed)로 정규화하려면 아래 스크립트를 실행하세요.

```sql
-- 파일 경로: apps/backend/scripts/update_embedding_status_3_states.sql
ALTER TABLE contexts ALTER COLUMN embedding_status SET DEFAULT 'processing';
UPDATE contexts
SET embedding_status = CASE
  WHEN embedding_status IS NULL THEN 'processing'
  WHEN embedding_status IN ('pending') THEN 'processing'
  WHEN embedding_status IN ('completed') THEN 'success'
  WHEN embedding_status IN ('processing','success','failed') THEN embedding_status
  ELSE 'processing'
END;
```

# Supabase 프로젝트 설정 가이드

## 1. Supabase 프로젝트 생성

### 1.1 프로젝트 생성
1. [Supabase Dashboard](https://supabase.com/dashboard)에 접속
2. "New Project" 클릭
3. 프로젝트 정보 입력:
   - **Name**: `context-hub`
   - **Database Password**: 안전한 비밀번호 생성
   - **Region**: 가장 가까운 리전 선택 (예: Asia Pacific - Singapore)
4. "Create new project" 클릭

### 1.2 API 키 확인
프로젝트 생성 후 다음 정보를 확인:
- **Project URL**: `https://[project-id].supabase.co`
- **anon public key**: Settings > API > Project API keys > anon public
- **service_role secret key**: Settings > API > Project API keys > service_role secret

## 2. 환경 변수 설정

### 2.1 .env 파일 생성
```bash
cd apps/backend
cp env.example .env
```

### 2.2 환경 변수 업데이트
`.env` 파일을 다음과 같이 수정:
```env
# Supabase Configuration
SUPABASE_URL=https://[your-project-id].supabase.co
SUPABASE_KEY=[your-anon-key]
SUPABASE_SERVICE_ROLE_KEY=[your-service-role-key]

# Database Configuration  
DATABASE_URL=postgresql://postgres:[your-db-password]@[project-id].supabase.co:5432/postgres

# Security Configuration
SECRET_KEY=[generate-a-strong-secret-key]
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Storage Configuration
STORAGE_BUCKET=documents

# Application Configuration
DEBUG=true
```

## 3. 연결 테스트

### 3.1 Python 클라이언트 설치
```bash
uv add supabase
```

### 3.2 연결 테스트 스크립트
```python
from supabase import create_client, Client
import os
from dotenv import load_dotenv

load_dotenv()

url = os.environ.get("SUPABASE_URL")
key = os.environ.get("SUPABASE_KEY")
supabase: Client = create_client(url, key)

# 연결 테스트
try:
    response = supabase.table('test').select("*").limit(1).execute()
    print("✅ Supabase 연결 성공!")
except Exception as e:
    print(f"❌ 연결 실패: {e}")
```

## 4. 다음 단계
- [ ] 데이터베이스 스키마 생성
- [ ] Storage 버킷 설정
- [ ] RLS 정책 설정 
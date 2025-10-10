# Context Hub Frontend

## 사용법

### 로컬 개발
```bash
# 바로 실행 가능 (별도 설정 불필요)
npm run dev
```

**API URL 변경이 필요한 경우만:**
```bash
# 환경파일 생성
cp env.template .env.local
# .env.local에서 VITE_API_BASE_URL 수정 후 npm run dev
```

### Docker 빌드

**기본 빌드 (기본값 사용)**
```bash
docker build -t context-hub-frontend .
docker build --build-arg VITE_API_BASE_URL=https://context-hub-backend-service:8000/api/v1 -t harbor.dev.trb.com/library/context-hub-frontend .
```

**API URL 변경이 필요한 경우만:**
```bash
# 프로덕션용
docker build \
  --build-arg VITE_API_BASE_URL=https://api.context-hub.com/api/v1 \
  -t context-hub-frontend:prod .
docker push harbor.dev.trb.com/library/context-hub-frontend

# Kubernetes용 (백엔드 서비스와 통신)
docker build \
  --build-arg VITE_API_BASE_URL=http://context-hub-backend-service:8000/api/v1 \
  -t context-hub-frontend:k8s .
```

### 환경변수

| 변수명 | 기본값 | 설명 |
|--------|--------|------|
| `VITE_API_BASE_URL` | `http://localhost:8000/api/v1` | 백엔드 API 서버 URL |

끝! 🎉

## Service Layer Architecture

이 프로젝트는 모듈화된 서비스 레이어 아키텍처를 사용하여 향후 API 연동 시 쉽게 전환할 수 있도록 설계되었습니다.

### 서비스 구조

```
src/services/
├── types.ts              # 서비스 인터페이스 정의
├── MockProjectService.ts # 임시 데이터 서비스
├── ApiProjectService.ts  # 실제 API 서비스 (구현 예정)
├── ServiceProvider.ts    # 서비스 프로바이더 및 의존성 주입
└── index.ts              # 서비스 모듈 익스포트
```

### 서비스 모드 전환

프로젝트는 현재 임시 데이터를 사용하는 `mock` 모드로 실행됩니다. 향후 API가 준비되면 다음과 같이 전환할 수 있습니다:

#### 1. 환경 변수 사용 (권장)
```bash
# .env 파일
VITE_SERVICE_MODE=api
VITE_API_URL=http://localhost:8000/api/v1
```

#### 2. 런타임에 모드 변경
```typescript
import { setServiceMode } from './src/services';

// Mock 데이터 사용
setServiceMode('mock');

// API 서비스 사용 
setServiceMode('api');
```

### API 서비스 구현

`ApiProjectService.ts` 파일에는 실제 API 구현을 위한 예시 코드가 TODO 주석으로 포함되어 있습니다. 

API 엔드포인트가 준비되면 다음 단계로 구현하세요:

1. `ApiProjectService.ts`의 각 메서드에서 TODO 주석을 해제하고 실제 API 호출 구현
2. 적절한 에러 핸들링 추가
3. API 응답 형식에 맞게 데이터 변환 로직 추가
4. 테스트 코드 작성

### 현재 구현 상태

- ✅ `IProjectService` 인터페이스 정의
- ✅ `MockProjectService` 완전 구현
- ⏳ `ApiProjectService` 골격 작성 (구현 대기)
- ✅ `ServiceProvider` 의존성 주입 패턴 구현
- ✅ 기존 `ProjectContext` 리팩터링 완료

### 사용 예시

```typescript
// 서비스 사용
import { getProjectService } from './src/services';

const projectService = getProjectService();
const data = await projectService.loadProjectData();

// 프로젝트 추가
const newProject = await projectService.addProject({
  id: 'proj-004',
  name: 'New Project',
  // ...
});
```

이 구조를 통해 UI 레이어에서는 데이터 소스의 변경을 인지하지 못하며, 서비스 레이어에서만 구현을 교체하면 됩니다. 
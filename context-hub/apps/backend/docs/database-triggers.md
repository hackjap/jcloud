# 데이터베이스 트리거 가이드

Context Hub 백엔드에서 사용 중인 PostgreSQL 트리거를 정리합니다. Supabase는 호스팅 환경이며, 아래 트리거들은 모두 표준 PostgreSQL plpgsql로 구현되어 Supabase의 Postgres에서 동작합니다.

## 개요
- 트리거 종류
  - updated_at 자동 갱신 트리거: 레코드 수정 시 `updated_at`을 현재 시각으로 자동 갱신
  - 워크스페이스 일관성 검증 트리거: `project_contexts` 삽입/수정 시 동일 워크스페이스 소속 여부 검증
- 정의 위치(원본 SQL)
  - `apps/backend/sql/schema.sql`
  - `apps/backend/sql/workspace_schema.sql`
  - `apps/backend/sql/workspace_mapping_schema.sql`
  - `apps/backend/sql/migration_workspace.sql`

## 트리거 상세

### 1) updated_at 자동 갱신
- 트리거 함수: `update_updated_at_column()`
  - 구현: plpgsql, 내용은 `NEW.updated_at = NOW(); RETURN NEW;`
  - 정의 위치: 
    - `apps/backend/sql/schema.sql`
    - `apps/backend/sql/migration_workspace.sql` (중복 정의, CREATE OR REPLACE)
  - 요구사항: 대상 테이블에 `updated_at TIMESTAMPTZ` 컬럼 존재

- 트리거 목록
  - `update_documents_updated_at` on `documents` (BEFORE UPDATE, FOR EACH ROW)
    - 정의 위치: `apps/backend/sql/schema.sql`
  - `update_contexts_updated_at` on `contexts` (BEFORE UPDATE, FOR EACH ROW)
    - 정의 위치: `apps/backend/sql/schema.sql`
  - `update_workspaces_updated_at` on `workspaces` (BEFORE UPDATE, FOR EACH ROW)
    - 정의 위치: `apps/backend/sql/workspace_schema.sql`, `apps/backend/sql/migration_workspace.sql`

- 의도 및 주의사항
  - 모든 UPDATE에서 `updated_at`을 서버 시각으로 자동 갱신하여, 변경 추적을 단순화합니다.
  - 타임존은 DB의 현재 설정을 따릅니다. Supabase 기본은 UTC입니다.
  - 앱 레벨에서 `updated_at`을 수동 갱신하려 하지 않아도 됩니다(트리거가 일괄 처리).

### 2) 워크스페이스 일관성 검증
- 트리거 함수: `check_project_context_workspace_consistency()`
  - 구현: plpgsql, `workspace_projects` / `workspace_contexts`에서 소속 워크스페이스를 수집하고 교집합이 없으면 EXCEPTION 발생
  - 정의 위치: `apps/backend/sql/workspace_mapping_schema.sql`
  - 의존 테이블: `project_contexts`, `workspace_projects`, `workspace_contexts`

- 트리거
  - 이름: `trigger_check_project_context_workspace_consistency`
  - 대상: `project_contexts`
  - 시점: BEFORE INSERT OR UPDATE, FOR EACH ROW
  - 역할: 동일 워크스페이스를 공유하지 않는 `project_id`–`context_id` 매핑을 차단
  - 실패 시 예시 메시지: `Project (<uuid>) and Context (<uuid>) do not share any common workspace`

- 성능/인덱스
  - 트리거 함수는 내부적으로 매핑 테이블을 조회합니다. 다음 인덱스가 포함되어 있습니다.
    - `workspace_projects(workspace_id)`, `workspace_projects(project_id)`
    - `workspace_contexts(workspace_id)`, `workspace_contexts(context_id)`

## 적용 순서(권장)
트리거 간 의존성을 고려한 SQL 실행 순서입니다.
1. `sql/schema.sql` (함수 `update_updated_at_column`, 기본 테이블/트리거 생성)
2. `sql/project_schema.sql` (projects, project_contexts 생성)
3. `sql/workspace_schema.sql` (workspaces 생성 및 updated_at 트리거 적용)
4. `sql/workspace_mapping_schema.sql` (workspace_* 매핑 및 일관성 검증 트리거 생성)
5. `sql/migration_workspace.sql` (기존 DB 마이그레이션 시 사용; 일부 정의는 중복이지만 idempotent)

참고: `CREATE TRIGGER`에는 IF NOT EXISTS가 없어, 동일 트리거를 중복 생성하면 오류가 납니다. 이미 있는 경우 아래 “재적용/정리”를 참고하세요.

## 재적용/정리(중복 정의 대비)
- 트리거 함수는 `CREATE OR REPLACE FUNCTION`으로 정의되어 안전하게 재적용됩니다.
- 트리거를 재생성해야 하는 경우, 사전 제거가 필요할 수 있습니다.

예시(SQL):
```sql
-- 트리거 제거
DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
DROP TRIGGER IF EXISTS update_contexts_updated_at ON contexts;
DROP TRIGGER IF EXISTS update_workspaces_updated_at ON workspaces;
DROP TRIGGER IF EXISTS trigger_check_project_context_workspace_consistency ON project_contexts;

-- 함수 제거(필요 시)
DROP FUNCTION IF EXISTS update_updated_at_column() CASCADE;
DROP FUNCTION IF EXISTS check_project_context_workspace_consistency() CASCADE;
```

## 검증 방법
- 트리거 목록 확인
```sql
-- PostgreSQL: 트리거 정의 확인
SELECT tg.tgname AS trigger_name,
       rel.relname AS table_name,
       pg_get_triggerdef(tg.oid) AS definition
FROM pg_trigger tg
JOIN pg_class rel ON rel.oid = tg.tgrelid
WHERE NOT tg.tgisinternal
ORDER BY table_name, trigger_name;
```

- 동작 테스트(예시)
```sql
-- 1) updated_at 자동 갱신
UPDATE documents SET title = title || ' (edited)' WHERE id = <some_uuid>;
SELECT updated_at FROM documents WHERE id = <some_uuid>; -- 값이 NOW()로 갱신되어야 함

-- 2) 워크스페이스 일관성
-- 선행: workspace_projects / workspace_contexts에 서로 다른 workspace로만 매핑
INSERT INTO project_contexts(project_id, context_id) VALUES (<p_uuid>, <c_uuid>);
-- 기대: EXCEPTION "do not share any common workspace"
```

## 트러블슈팅
- 오류: “function update_updated_at_column() does not exist”
  - 원인: 함수가 생성되기 전에 트리거를 만들거나 대상 테이블에 `updated_at` 컬럼이 없음
  - 조치: `schema.sql`을 먼저 적용하고, 대상 테이블에 `updated_at` 컬럼이 있는지 확인

- 오류: “trigger … already exists”
  - 원인: 기존 트리거가 존재하는 상태에서 재생성 시도
  - 조치: 위 “재적용/정리” 절차로 DROP 후 CREATE 수행

- 오류: “do not share any common workspace”
  - 원인: `project_id`와 `context_id`가 어떤 워크스페이스도 공유하지 않음
  - 조치: `workspace_projects`와 `workspace_contexts`에 동일한 `workspace_id`로 매핑 후 다시 시도

## Supabase 적용 팁
- Supabase SQL Editor 또는 psql로 위 SQL 스크립트를 적용합니다.
- RLS 정책과 함께 사용할 때는 트리거 동작에 필요한 테이블 조회가 차단되지 않도록 정책을 검토하세요.
- 운영 환경에서는 트리거/함수 변경 시 다운타임 최소화를 위해 트랜잭션 묶음 적용을 권장합니다.


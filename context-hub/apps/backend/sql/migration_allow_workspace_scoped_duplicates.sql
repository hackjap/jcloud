-- Migration: Allow workspace-scoped duplicate names for projects
-- Context: We manage uniqueness per-workspace via mapping tables (workspace_projects),
-- so global UNIQUE constraint on projects.name must be dropped.

-- 1) Drop global unique constraint on projects.name (created by `UNIQUE` clause)
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_name_key;

-- 2) Ensure a non-unique index exists for query performance by name
CREATE INDEX IF NOT EXISTS idx_projects_name ON projects(name);

-- 3) Optional: verify
-- SELECT indexdef FROM pg_indexes WHERE tablename = 'projects' AND indexname = 'idx_projects_name';

-- Notes:
-- - Workspace-level duplication is enforced at application level using
--   `workspace_projects` mapping table with (workspace_id, project_id) PK.
-- - 중복 제어는 애플리케이션 레벨에서 워크스페이스 범위로만 수행합니다.
--   전역 생성 경로에서도 전역 중복 검사는 수행하지 않습니다.

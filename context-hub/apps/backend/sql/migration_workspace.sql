-- Context Hub Workspace Migration Script
-- PostgreSQL 워크스페이스 기능 추가를 위한 매핑 테이블 기반 마이그레이션

-- ========================================
-- 1단계: Workspaces 테이블 생성
-- ========================================

-- Workspaces 테이블 생성
CREATE TABLE IF NOT EXISTS workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE, -- 워크스페이스명 (고유)
    description TEXT, -- 워크스페이스 설명
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'suspended')), -- 워크스페이스 상태
    metadata JSON DEFAULT '{}', -- 추가 메타데이터 (JSON 형태)
    is_deleted BOOLEAN DEFAULT FALSE, -- 소프트 딜리트 플래그
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 성능 최적화를 위한 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_workspaces_name ON workspaces(name);
CREATE INDEX IF NOT EXISTS idx_workspaces_status ON workspaces(status);
CREATE INDEX IF NOT EXISTS idx_workspaces_is_deleted ON workspaces(is_deleted);
CREATE INDEX IF NOT EXISTS idx_workspaces_created_at ON workspaces(created_at);

-- 복합 인덱스 (활성 워크스페이스 조회 최적화)
CREATE INDEX IF NOT EXISTS idx_workspaces_active ON workspaces(is_deleted, status) WHERE is_deleted = FALSE;

-- updated_at 트리거 함수 생성 (독립성 확보)
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE 'plpgsql';

-- updated_at 트리거 적용
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 2단계는 제거되었습니다: 특정 이름의 기본 워크스페이스를 생성하지 않습니다.
-- 사용자는 애플리케이션에서 워크스페이스를 명시적으로 생성/선택해야 합니다.

-- ========================================
-- 3단계: 워크스페이스 매핑 테이블 생성
-- ========================================

-- 워크스페이스-프로젝트 매핑 테이블 (간소화)
CREATE TABLE IF NOT EXISTS workspace_projects (
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (workspace_id, project_id)
);

-- 워크스페이스-컨텍스트 매핑 테이블 (간소화)
CREATE TABLE IF NOT EXISTS workspace_contexts (
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    context_id UUID NOT NULL REFERENCES contexts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    PRIMARY KEY (workspace_id, context_id)
);

-- ========================================
-- 4단계: 매핑 테이블 인덱스 생성
-- ========================================

-- 필수 인덱스만 생성
CREATE INDEX IF NOT EXISTS idx_workspace_projects_workspace_id ON workspace_projects(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_projects_project_id ON workspace_projects(project_id);
CREATE INDEX IF NOT EXISTS idx_workspace_contexts_workspace_id ON workspace_contexts(workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_contexts_context_id ON workspace_contexts(context_id);

-- 5단계는 제거되었습니다: 기존 데이터를 임의의 기본 워크스페이스에 자동 매핑하지 않습니다.
-- 필요 시 애플리케이션 레벨에서 워크스페이스를 생성하고 프로젝트/컨텍스트를 매핑하세요.

-- ========================================
-- 6단계: 데이터 일관성 제약 조건 추가
-- ========================================


-- ========================================
-- 마이그레이션 완료 확인
-- ========================================

-- 간단한 마이그레이션 완료 확인
DO $$
BEGIN
    RAISE NOTICE '✅ Workspace migration completed successfully!';
    RAISE NOTICE '✅ Workspaces: %', (SELECT COUNT(*) FROM workspaces);
    RAISE NOTICE '✅ Project mappings: %', (SELECT COUNT(*) FROM workspace_projects);
    RAISE NOTICE '✅ Context mappings: %', (SELECT COUNT(*) FROM workspace_contexts);
END $$;

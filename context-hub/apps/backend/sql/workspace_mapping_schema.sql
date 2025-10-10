-- Context Hub Workspace Mapping Schema
-- PostgreSQL 스키마 정의 - 워크스페이스 매핑 테이블 (무의존 설계)

-- ========================================
-- 워크스페이스-프로젝트 매핑 테이블
-- ========================================

-- 워크스페이스와 프로젝트 간의 N:M 관계 매핑
CREATE TABLE workspace_projects (
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID, -- 향후 인증 시 사용
    -- 복합 기본키: 워크스페이스-프로젝트 쌍을 고유하게 식별
    PRIMARY KEY (workspace_id, project_id)
);

-- ========================================
-- 워크스페이스-컨텍스트 매핑 테이블
-- ========================================

-- 워크스페이스와 컨텍스트 간의 N:M 관계 매핑
CREATE TABLE workspace_contexts (
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    context_id UUID NOT NULL REFERENCES contexts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID, -- 향후 인증 시 사용
    -- 복합 기본키: 워크스페이스-컨텍스트 쌍을 고유하게 식별
    PRIMARY KEY (workspace_id, context_id)
);

-- ========================================
-- 성능 최적화를 위한 인덱스 생성
-- ========================================

-- workspace_projects 테이블 인덱스
CREATE INDEX idx_workspace_projects_workspace_id ON workspace_projects(workspace_id);
CREATE INDEX idx_workspace_projects_project_id ON workspace_projects(project_id);
CREATE INDEX idx_workspace_projects_created_at ON workspace_projects(created_at);

-- workspace_contexts 테이블 인덱스
CREATE INDEX idx_workspace_contexts_workspace_id ON workspace_contexts(workspace_id);
CREATE INDEX idx_workspace_contexts_context_id ON workspace_contexts(context_id);
CREATE INDEX idx_workspace_contexts_created_at ON workspace_contexts(created_at);

-- 복합 인덱스 (빈번한 JOIN 쿼리 최적화)
CREATE INDEX idx_workspace_projects_lookup ON workspace_projects(project_id, workspace_id);
CREATE INDEX idx_workspace_contexts_lookup ON workspace_contexts(context_id, workspace_id);

-- ========================================
-- project_contexts 테이블 워크스페이스 일관성 제약조건
-- ========================================

-- project_contexts에서 서로 다른 워크스페이스의 프로젝트-컨텍스트 매핑 방지
CREATE OR REPLACE FUNCTION check_project_context_workspace_consistency()
RETURNS TRIGGER AS $$
DECLARE
    project_workspaces UUID[];
    context_workspaces UUID[];
    common_workspaces UUID[];
BEGIN
    -- 프로젝트가 속한 워크스페이스들 조회
    SELECT ARRAY_AGG(workspace_id) INTO project_workspaces
    FROM workspace_projects 
    WHERE project_id = NEW.project_id;
    
    -- 컨텍스트가 속한 워크스페이스들 조회
    SELECT ARRAY_AGG(workspace_id) INTO context_workspaces
    FROM workspace_contexts 
    WHERE context_id = NEW.context_id;
    
    -- 공통 워크스페이스가 있는지 확인
    SELECT ARRAY_AGG(ws) INTO common_workspaces
    FROM UNNEST(project_workspaces) AS ws
    WHERE ws = ANY(context_workspaces);
    
    -- 공통 워크스페이스가 없으면 오류
    IF common_workspaces IS NULL OR array_length(common_workspaces, 1) IS NULL THEN
        RAISE EXCEPTION 'Project (%) and Context (%) do not share any common workspace', 
            NEW.project_id, NEW.context_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- project_contexts 테이블에 트리거 적용
CREATE TRIGGER trigger_check_project_context_workspace_consistency
    BEFORE INSERT OR UPDATE ON project_contexts
    FOR EACH ROW
    EXECUTE FUNCTION check_project_context_workspace_consistency();

-- ========================================
-- 편의 함수들
-- ========================================

-- 워크스페이스의 모든 프로젝트 조회 함수
CREATE OR REPLACE FUNCTION get_workspace_projects(workspace_uuid UUID)
RETURNS TABLE(
    project_id UUID,
    name VARCHAR(50),
    description TEXT,
    status VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.name, p.description, p.status, p.created_at
    FROM projects p
    JOIN workspace_projects wp ON p.id = wp.project_id
    WHERE wp.workspace_id = workspace_uuid
    ORDER BY p.created_at DESC;
END;
$$ LANGUAGE plpgsql;

-- 워크스페이스의 모든 컨텍스트 조회 함수
CREATE OR REPLACE FUNCTION get_workspace_contexts(workspace_uuid UUID)
RETURNS TABLE(
    context_id UUID,
    name VARCHAR(255),
    description TEXT,
    context_type VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE
) AS $$
BEGIN
    RETURN QUERY
    SELECT c.id, c.name, c.description, c.context_type, c.created_at
    FROM contexts c
    JOIN workspace_contexts wc ON c.id = wc.context_id
    WHERE wc.workspace_id = workspace_uuid
    ORDER BY c.created_at DESC;
END;
$$ LANGUAGE plpgsql;
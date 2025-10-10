-- Context Hub Project Management Schema
-- PostgreSQL 스키마 정의 - Project 테이블 및 관련 구조

-- Project 테이블 생성
-- 프로젝트 정보를 저장하는 핵심 테이블
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(50) NOT NULL, -- 프로젝트명 (워크스페이스 범위 중복 허용)
    description TEXT, -- 프로젝트 설명
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'completed', 'on_hold')), -- 프로젝트 상태
    tags TEXT[] DEFAULT '{}', -- 프로젝트 태그 (배열)
    metadata JSON DEFAULT '{}', -- 추가 메타데이터 (JSON 형태)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ProjectContext 매핑 테이블 생성
-- 프로젝트와 컨텍스트 간의 1:N 관계를 매핑
CREATE TABLE project_contexts (
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    context_id UUID NOT NULL REFERENCES contexts(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    -- 복합 기본키: 프로젝트-컨텍스트 쌍을 고유하게 식별
    PRIMARY KEY (project_id, context_id)
);

-- 성능 최적화를 위한 인덱스 생성
-- Project 테이블 인덱스
CREATE INDEX idx_projects_name ON projects(name);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_tags ON projects USING GIN(tags);
CREATE INDEX idx_projects_created_at ON projects(created_at);

-- ProjectContext 매핑 테이블 인덱스
CREATE INDEX idx_project_contexts_project_id ON project_contexts(project_id);
CREATE INDEX idx_project_contexts_context_id ON project_contexts(context_id);
CREATE INDEX idx_project_contexts_created_at ON project_contexts(created_at);


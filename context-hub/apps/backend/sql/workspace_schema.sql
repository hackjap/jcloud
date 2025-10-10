-- Context Hub Workspace Management Schema
-- PostgreSQL 스키마 정의 - Workspace 테이블 및 관련 구조

-- Workspaces 테이블 생성
-- 워크스페이스 정보를 저장하는 핵심 테이블
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL UNIQUE, -- 워크스페이스명 (고유)
    description TEXT, -- 워크스페이스 설명
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'archived', 'suspended')), -- 워크스페이스 상태
    metadata JSON DEFAULT '{}', -- 추가 메타데이터 (JSON 형태)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 성능 최적화를 위한 인덱스 생성
-- Workspace 테이블 인덱스
CREATE INDEX idx_workspaces_name ON workspaces(name);
CREATE INDEX idx_workspaces_status ON workspaces(status);
CREATE INDEX idx_workspaces_created_at ON workspaces(created_at);

-- updated_at 트리거 적용
CREATE TRIGGER update_workspaces_updated_at BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 기본 워크스페이스는 자동 생성하지 않습니다.
-- 사용자가 애플리케이션에서 명시적으로 생성/선택해야 합니다.

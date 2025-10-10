-- Context Hub Database Schema
-- PostgreSQL 스키마 정의

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_vector";

-- Create custom types
CREATE TYPE document_status AS ENUM ('active', 'archived', 'draft');
CREATE TYPE context_type AS ENUM ('document', 'session', 'user');

-- Documents table
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    content TEXT,
    file_path VARCHAR(500),
    file_type VARCHAR(50) NOT NULL, -- 'markdown', 'pdf', 'html'
    file_size BIGINT,
    version VARCHAR(50) DEFAULT '1.0.0',
    tags TEXT[] DEFAULT '{}', -- Array of tags with default empty array
    team VARCHAR(100),
    status document_status DEFAULT 'active',
    metadata JSON DEFAULT '{}', -- Changed from JSONB to JSON for consistency
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

-- Contexts table for MCP (Model Context Protocol)
CREATE TABLE contexts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    context_type context_type NOT NULL,
    content JSON NOT NULL, -- Context content as JSON (changed from JSONB to JSON for SQLAlchemy compatibility)
    document_ids UUID[] DEFAULT '{}', -- Array of related document IDs with default empty array
    session_id VARCHAR(255), -- For session-based contexts
    user_id UUID, -- For user-specific contexts
    version VARCHAR(50) DEFAULT '1.0.0',
    is_active BOOLEAN DEFAULT true,
    metadata JSON DEFAULT '{}', -- Changed from JSONB to JSON for SQLAlchemy compatibility
    token_count INTEGER DEFAULT 0, -- Number of tokens in content
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by UUID,
    updated_by UUID
);

-- Audit logs table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'read'
    table_name VARCHAR(100) NOT NULL,
    record_id UUID,
    old_values JSON, -- Changed from JSONB to JSON for consistency
    new_values JSON, -- Changed from JSONB to JSON for consistency
    user_id UUID,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Document embeddings table for vector search
CREATE TABLE document_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    content_chunk TEXT NOT NULL,
    embedding vector(1536), -- OpenAI embedding dimension
    chunk_index INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX idx_documents_title ON documents(title);
CREATE INDEX idx_documents_tags ON documents USING GIN(tags);
CREATE INDEX idx_documents_team ON documents(team);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_created_at ON documents(created_at);

CREATE INDEX idx_contexts_type ON contexts(context_type);
CREATE INDEX idx_contexts_session_id ON contexts(session_id);
CREATE INDEX idx_contexts_user_id ON contexts(user_id);
CREATE INDEX idx_contexts_is_active ON contexts(is_active);

CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_table_name ON audit_logs(table_name);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);

CREATE INDEX idx_document_embeddings_document_id ON document_embeddings(document_id);
CREATE INDEX idx_document_embeddings_embedding ON document_embeddings USING ivfflat (embedding vector_cosine_ops);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contexts_updated_at BEFORE UPDATE ON contexts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Row Level Security (RLS) - 초기 완화 설정
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE contexts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_embeddings ENABLE ROW LEVEL SECURITY;

-- 초기 RLS 정책 (모든 사용자에게 읽기/쓰기 허용)
CREATE POLICY "Allow all operations on documents" ON documents
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on contexts" ON contexts
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on audit_logs" ON audit_logs
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on document_embeddings" ON document_embeddings
    FOR ALL USING (true) WITH CHECK (true);

-- Insert sample data for testing
INSERT INTO documents (title, content, file_type, tags, team, version) VALUES
('API 가이드', '# API 가이드\n\n이 문서는 Context Hub API 사용법을 설명합니다.', 'markdown', ARRAY['api', 'guide'], 'backend', '1.0.0'),
('인증 모듈 문서', '# 인증 모듈\n\nJWT 기반 인증 시스템 구현 가이드', 'markdown', ARRAY['auth', 'jwt'], 'security', '1.0.0'),
('배포 가이드', '# 배포 가이드\n\nDocker를 사용한 배포 방법', 'markdown', ARRAY['deployment', 'docker'], 'devops', '1.0.0');

-- Insert sample context
INSERT INTO contexts (name, description, context_type, content, document_ids) VALUES
('API 개발 컨텍스트', 'API 개발 관련 문서 컨텍스트', 'document', 
 '{"description": "API 개발 관련 문서들의 컨텍스트", "keywords": ["api", "development"]}', 
 ARRAY[(SELECT id FROM documents WHERE title = 'API 가이드' LIMIT 1)]);

-- Insert sample audit log
INSERT INTO audit_logs (action, table_name, record_id, new_values) VALUES
('create', 'documents', (SELECT id FROM documents WHERE title = 'API 가이드' LIMIT 1), 
 '{"title": "API 가이드", "file_type": "markdown"}'); 
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { DocumentUpload } from '../pages/DocumentUpload';
import { DocumentList } from '../pages/DocumentList';
import { DocumentDetail } from '../pages/DocumentDetail';
import { contextApi } from '../lib/api';

// Mock the API
jest.mock('../lib/api', () => ({
  contextApi: {
    createContext: jest.fn(),
    getContexts: jest.fn(),
    getContext: jest.fn(),
    updateContext: jest.fn(),
    deleteContext: jest.fn(),
  }
}));

const mockContextApi = contextApi as jest.Mocked<typeof contextApi>;

// Test wrapper component
const TestWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <BrowserRouter>
    {children}
  </BrowserRouter>
);

describe('Document Management E2E Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Document Upload Flow', () => {
    test('should upload document with metadata successfully', async () => {
      const mockCreateContext = mockContextApi.createContext as jest.Mock;
      mockCreateContext.mockResolvedValue({
        id: 'test-id',
        name: 'Test Document',
        version: '1.0.0',
        content: { type: 'markdown', content: 'Test content' },
        metadata: { tags: ['test'], team: 'Test Team' }
      });

      render(
        <TestWrapper>
          <DocumentUpload />
        </TestWrapper>
      );

      // Fill in the form
      fireEvent.change(screen.getByLabelText(/제목/), {
        target: { value: 'Test Document' }
      });
      fireEvent.change(screen.getByLabelText(/내용/), {
        target: { value: 'Test content' }
      });
      fireEvent.change(screen.getByLabelText(/버전/), {
        target: { value: '1.0.0' }
      });

      // Add tag
      fireEvent.change(screen.getByPlaceholderText(/태그 입력/), {
        target: { value: 'test' }
      });
      fireEvent.click(screen.getByText('추가'));

      // Submit form
      fireEvent.click(screen.getByText(/Context 업로드/));

      await waitFor(() => {
        expect(mockCreateContext).toHaveBeenCalledWith(
          expect.objectContaining({
            name: 'Test Document',
            version: '1.0.0',
            content: expect.objectContaining({
              tags: ['test']
            })
          })
        );
      });
    });

    test('should show error for duplicate version', async () => {
      const mockGetContexts = mockContextApi.getContexts as jest.Mock;
      mockGetContexts.mockResolvedValue({
        contexts: [{
          id: 'existing-id',
          name: 'Test Document',
          version: '1.0.0'
        }]
      });

      render(
        <TestWrapper>
          <DocumentUpload />
        </TestWrapper>
      );

      // Fill in the form with duplicate
      fireEvent.change(screen.getByLabelText(/제목/), {
        target: { value: 'Test Document' }
      });
      fireEvent.change(screen.getByLabelText(/버전/), {
        target: { value: '1.0.0' }
      });

      await waitFor(() => {
        expect(screen.getByText(/동일한 제목과 버전의 Context가 이미 존재합니다/)).toBeInTheDocument();
      });
    });
  });

  describe('Document List and Filtering', () => {
    test('should display documents with filtering', async () => {
      const mockGetContexts = mockContextApi.getContexts as jest.Mock;
      mockGetContexts.mockResolvedValue({
        contexts: [
          {
            id: '1',
            name: 'Document 1',
            version: '1.0.0',
            content: { type: 'markdown', content: 'Content 1', tags: ['frontend'], team: 'Dev Team' },
            metadata: { tags: ['frontend'], team: 'Dev Team' }
          },
          {
            id: '2',
            name: 'Document 2',
            version: '2.0.0',
            content: { type: 'markdown', content: 'Content 2', tags: ['backend'], team: 'Dev Team' },
            metadata: { tags: ['backend'], team: 'Dev Team' }
          }
        ],
        total: 2,
        has_next: false
      });

      render(
        <TestWrapper>
          <DocumentList />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Document 1')).toBeInTheDocument();
        expect(screen.getByText('Document 2')).toBeInTheDocument();
      });

      // Test filtering
      fireEvent.click(screen.getByText(/필터/));
      
      await waitFor(() => {
        expect(screen.getByText(/태그/)).toBeInTheDocument();
        expect(screen.getByText(/버전/)).toBeInTheDocument();
        expect(screen.getByText(/팀/)).toBeInTheDocument();
      });
    });

    test('should group documents by title and show version count', async () => {
      const mockGetContexts = mockContextApi.getContexts as jest.Mock;
      mockGetContexts.mockResolvedValue({
        contexts: [
          {
            id: '1',
            name: 'Same Document',
            version: '1.0.0',
            content: { type: 'markdown', content: 'Content 1' }
          },
          {
            id: '2',
            name: 'Same Document',
            version: '2.0.0',
            content: { type: 'markdown', content: 'Content 2' }
          }
        ],
        total: 2,
        has_next: false
      });

      render(
        <TestWrapper>
          <DocumentList />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('2개 버전')).toBeInTheDocument();
        expect(screen.getByText('최신 버전 표시')).toBeInTheDocument();
      });
    });
  });

  describe('Document Detail and Version Management', () => {
    test('should display document detail with version information', async () => {
      const mockGetContext = mockContextApi.getContext as jest.Mock;
      mockGetContext.mockResolvedValue({
        id: 'test-id',
        name: 'Test Document',
        version: '1.0.0',
        content: { 
          type: 'markdown', 
          content: 'Test content',
          tags: ['test'],
          team: 'Test Team'
        },
        metadata: { tags: ['test'], team: 'Test Team' }
      });

      render(
        <TestWrapper>
          <DocumentDetail />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Test Document')).toBeInTheDocument();
        expect(screen.getByText('v1.0.0')).toBeInTheDocument();
        expect(screen.getByText('test')).toBeInTheDocument();
        expect(screen.getByText('Test Team')).toBeInTheDocument();
      });
    });

    test('should delete document successfully', async () => {
      const mockGetContext = mockContextApi.getContext as jest.Mock;
      const mockDeleteContext = mockContextApi.deleteContext as jest.Mock;
      
      mockGetContext.mockResolvedValue({
        id: 'test-id',
        name: 'Test Document',
        version: '1.0.0',
        content: { type: 'markdown', content: 'Test content' }
      });
      mockDeleteContext.mockResolvedValue({ id: 'test-id' });

      // Mock window.confirm
      window.confirm = jest.fn(() => true);

      render(
        <TestWrapper>
          <DocumentDetail />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(screen.getByText('Test Document')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByText(/삭제/));

      await waitFor(() => {
        expect(mockDeleteContext).toHaveBeenCalledWith('test-id');
      });
    });
  });

  describe('Filter Component Integration', () => {
    test('should apply filters and update document list', async () => {
      const mockGetContexts = mockContextApi.getContexts as jest.Mock;
      mockGetContexts.mockResolvedValue({
        contexts: [
          {
            id: '1',
            name: 'Filtered Document',
            version: '1.0.0',
            content: { type: 'markdown', content: 'Content', tags: ['frontend'], team: 'Dev Team' },
            metadata: { tags: ['frontend'], team: 'Dev Team' }
          }
        ],
        total: 1,
        has_next: false
      });

      render(
        <TestWrapper>
          <DocumentList />
        </TestWrapper>
      );

      // Open filter panel
      fireEvent.click(screen.getByText(/필터/));

      await waitFor(() => {
        expect(screen.getByText(/태그/)).toBeInTheDocument();
      });

      // Add tag filter
      fireEvent.change(screen.getByPlaceholderText(/태그 입력/), {
        target: { value: 'frontend' }
      });
      fireEvent.click(screen.getByText('추가'));

      // Apply filters
      fireEvent.click(screen.getByText(/필터 적용/));

      await waitFor(() => {
        expect(mockGetContexts).toHaveBeenCalledWith(
          expect.objectContaining({
            tags: 'frontend'
          })
        );
      });
    });
  });
}); 
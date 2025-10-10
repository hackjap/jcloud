/**
 * Document conversion types
 */

export interface ConversionResult {
  markdown: string;
  title: string;
  metadata?: Record<string, any>;
  original_filename: string;
  file_size: number;
  processing_time: number;
  
  // AI 처리 결과 (선택사항)
  ai_analysis?: any;
  enhanced_markdown?: string;
  enhancement_result?: any;
  template_recommendations?: any;
  ai_processing_time?: number;
  ai_processing_summary?: string;
}

export interface SupportedFormatsInfo {
  extensions: string[];
  mime_types: string[];
  max_file_size: number;
  max_file_size_mb: number;
}

export interface FileUploadProgress {
  loaded: number;
  total: number;
  percentage: number;
}

export interface SupportedFileType {
  ext: string;
  mimeType: string;
  description: string;
}

// Supported file types configuration
export const SUPPORTED_FILE_TYPES: Record<string, SupportedFileType> = {
  'application/pdf': {
    ext: 'pdf',
    mimeType: 'application/pdf',
    description: 'PDF Document',
  },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': {
    ext: 'docx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    description: 'Word Document',
  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': {
    ext: 'pptx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    description: 'PowerPoint Presentation',
  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ext: 'xlsx',
    mimeType:
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    description: 'Excel Spreadsheet',
  },
  'text/html': {
    ext: 'html',
    mimeType: 'text/html',
    description: 'HTML Document',
  },
  'text/csv': {
    ext: 'csv',
    mimeType: 'text/csv',
    description: 'CSV File',
  },
  'image/jpeg': {
    ext: 'jpg',
    mimeType: 'image/jpeg',
    description: 'JPEG Image',
  },
  'image/png': {
    ext: 'png',
    mimeType: 'image/png',
    description: 'PNG Image',
  },
  'image/gif': {
    ext: 'gif',
    mimeType: 'image/gif',
    description: 'GIF Image',
  },
};

export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

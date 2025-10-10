/**
 * Document conversion API client
 */

import {
  ConversionResult,
  SupportedFormatsInfo,
} from '../types/documentConversion';
import { config } from './config';

// Use unified base URL (expects '/api/v1')
const API_BASE_URL = config.apiBaseUrl;

/**
 * API Error class
 */
export class DocumentConversionApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errorCode?: string,
    public details?: any
  ) {
    super(message);
    this.name = 'DocumentConversionApiError';
  }
}

/**
 * Handle API response
 */
const handleResponse = async <T>(response: Response): Promise<T> => {
  if (!response.ok) {
    let errorData: any;

    try {
      errorData = await response.json();
    } catch {
      throw new DocumentConversionApiError(
        `HTTP ${response.status}: ${response.statusText}`,
        response.status
      );
    }

    throw new DocumentConversionApiError(
      errorData.detail || `HTTP ${response.status} Error`,
      response.status,
      errorData.error_code,
      errorData.details
    );
  }

  return response.json();
};

/**
 * Convert document to markdown
 */
export const convertDocument = async (
  file: File,
  options: {
    convertImages?: boolean;
    extractMetadata?: boolean;
  } = {}
): Promise<ConversionResult> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('convert_images', String(options.convertImages ?? true));
  formData.append('extract_metadata', String(options.extractMetadata ?? true));

  const response = await fetch(`${API_BASE_URL}/document-conversion/convert`, {
    method: 'POST',
    body: formData,
  });

  return handleResponse<ConversionResult>(response);
};

/**
 * Get supported file formats
 */
export const getSupportedFormats = async (): Promise<SupportedFormatsInfo> => {
  const response = await fetch(
    `${API_BASE_URL}/document-conversion/supported-formats`
  );
  return handleResponse<SupportedFormatsInfo>(response);
};

/**
 * Health check for document conversion service
 */
export const healthCheck = async (): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/document-conversion/health`);
  return handleResponse<any>(response);
};

/**
 * Get formats help information
 */
export const getFormatsHelp = async (): Promise<any> => {
  const response = await fetch(
    `${API_BASE_URL}/document-conversion/formats-help`
  );
  return handleResponse<any>(response);
};

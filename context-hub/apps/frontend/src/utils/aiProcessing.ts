/**
 * AI 처리 관련 API 클라이언트 함수 (타입 주석 제거하여 ESLint 파서 오류 방지)
 */
import { config } from '../lib/config';

// API base URL resolution (use same mechanism as other API clients)
const API_DOCUMENT_CONVERSION_BASE = `${config.apiBaseUrl}/document-conversion`;

// API 요청 공통 헤더
const getHeaders = () => ({
  'Content-Type': 'application/json',
});

// API 에러 처리 함수
class AIProcessingError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'AIProcessingError';
    this.status = status;
    this.details = details;
  }
}

const handleApiResponse = async response => {
  if (!response.ok) {
    let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
    let errorDetails = null;

    try {
      const errorData = await response.json();
      errorMessage = errorData.detail || errorData.message || errorMessage;
      errorDetails = errorData;
    } catch {
      // JSON 파싱 실패시 기본 메시지 사용
    }

    throw new AIProcessingError(errorMessage, response.status, errorDetails);
  }

  return response.json();
};

/**
 * 문서 분석 API 호출
 */
export const analyzeDocument = async request => {
  try {
    const response = await fetch(`${API_DOCUMENT_CONVERSION_BASE}/analyze`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(request),
    });

    return handleApiResponse(response);
  } catch (error) {
    if (error instanceof AIProcessingError) {
      throw error;
    }
    throw new AIProcessingError(
      `문서 분석 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
  }
};

/**
 * 마크다운 품질 향상 API 호출
 */
export const enhanceMarkdown = async request => {
  try {
    const response = await fetch(`${API_DOCUMENT_CONVERSION_BASE}/enhance`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(request),
    });

    return handleApiResponse(response);
  } catch (error) {
    if (error instanceof AIProcessingError) {
      throw error;
    }
    throw new AIProcessingError(
      `마크다운 품질 향상 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
  }
};

/**
 * 템플릿 추천 API 호출
 */
export const recommendTemplate = async request => {
  try {
    const response = await fetch(
      `${API_DOCUMENT_CONVERSION_BASE}/recommend-template`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(request),
      }
    );

    return handleApiResponse(response);
  } catch (error) {
    if (error instanceof AIProcessingError) {
      throw error;
    }
    throw new AIProcessingError(
      `템플릿 추천 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
  }
};

/**
 * 템플릿 적용 API 호출
 */
export const applyTemplate = async request => {
  try {
    const response = await fetch(
      `${API_DOCUMENT_CONVERSION_BASE}/apply-template`,
      {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(request),
      }
    );

    return handleApiResponse(response);
  } catch (error) {
    if (error instanceof AIProcessingError) {
      throw error;
    }
    throw new AIProcessingError(
      `템플릿 적용 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
  }
};

/**
 * AI 처리 시스템 헬스체크 API 호출
 */
export const checkAIHealth = async () => {
  try {
    const response = await fetch(`${API_DOCUMENT_CONVERSION_BASE}/ai-health`, {
      method: 'GET',
      headers: getHeaders(),
    });

    return handleApiResponse(response);
  } catch (error) {
    if (error instanceof AIProcessingError) {
      throw error;
    }
    throw new AIProcessingError(
      `AI 시스템 상태 확인 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
  }
};

/**
 * 통합 AI 처리 함수 - 분석 → 향상 → 추천을 순차적으로 처리
 */
export const processDocumentWithAI = async (
  markdown,
  originalFilename,
  options = {},
  onProgress
) => {
  const {
    enableAnalysis = true,
    enableEnhancement = false,
    enableRecommendation = true,
    analysisOptions = {},
    enhancementOptions = {},
    maxRecommendations = 3,
  } = options;

  const result: {
    analysis?: DocumentAnalysisResponse;
    enhancement?: MarkdownEnhancementResponse;
    recommendations?: TemplateRecommendationResponse;
    finalMarkdown: string;
  } = {
    finalMarkdown: markdown,
  };

  let currentMarkdown = markdown;
  let totalSteps = 0;
  let currentStep = 0;

  // 활성화된 단계 수 계산
  if (enableAnalysis) totalSteps++;
  if (enableEnhancement) totalSteps++;
  if (enableRecommendation) totalSteps++;

  try {
    // 1. 문서 분석
    if (enableAnalysis) {
      currentStep++;
      onProgress?.(
        'analyzing',
        (currentStep / totalSteps) * 100,
        '문서 구조와 내용을 분석하고 있습니다...'
      );

      result.analysis = await analyzeDocument({
        markdown_content: currentMarkdown,
        original_filename: originalFilename,
        analysis_options: analysisOptions,
      });
    }

    // 2. 마크다운 품질 향상
    if (enableEnhancement) {
      currentStep++;
      onProgress?.(
        'enhancing',
        (currentStep / totalSteps) * 100,
        '마크다운 품질을 향상시키고 있습니다...'
      );

      result.enhancement = await enhanceMarkdown({
        markdown_content: currentMarkdown,
        enhancement_options: enhancementOptions,
      });

      // 향상된 마크다운으로 업데이트
      if (result.enhancement.enhanced_markdown) {
        currentMarkdown = result.enhancement.enhanced_markdown;
        result.finalMarkdown = currentMarkdown;
      }
    }

    // 3. 템플릿 추천
    if (enableRecommendation) {
      currentStep++;
      onProgress?.(
        'recommending',
        (currentStep / totalSteps) * 100,
        '적합한 템플릿을 추천하고 있습니다...'
      );

      result.recommendations = await recommendTemplate({
        markdown_content: currentMarkdown,
        document_analysis: result.analysis,
        max_recommendations: maxRecommendations,
      });
    }

    onProgress?.('completed', 100, 'AI 처리가 완료되었습니다!');
    return result;
  } catch (error) {
    onProgress?.(
      'error',
      0,
      `처리 중 오류가 발생했습니다: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
    );
    throw error;
  }
};

/**
 * AI 기능 사용 가능 여부 확인
 */
export const checkAIAvailability = async (): Promise<boolean> => {
  try {
    const health = await checkAIHealth();
    return health.status === 'healthy' || health.status === 'degraded';
  } catch {
    return false;
  }
};

/**
 * 처리 시간 포맷팅 유틸리티
 */
export const formatProcessingTime = (seconds: number): string => {
  if (seconds < 1) {
    return `${Math.round(seconds * 1000)}ms`;
  }
  return `${seconds.toFixed(2)}초`;
};

/**
 * 오류 메시지 포맷팅 유틸리티
 */
export const formatAIError = (error: unknown): string => {
  if (error instanceof AIProcessingError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return '알 수 없는 오류가 발생했습니다';
};

// Export the error class for use in components
export { AIProcessingError };

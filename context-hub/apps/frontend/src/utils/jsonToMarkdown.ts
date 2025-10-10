/**
 * JSON 데이터를 읽기 쉬운 마크다운 형태로 변환하는 유틸리티 함수들
 */

/**
 * 안전한 문자열 변환 함수
 * 객체를 JSON 문자열로 변환하되, 실패 시 안전한 대안을 제공
 */
export const safeStringify = (obj: any): string => {
  if (typeof obj === 'string') return obj;
  if (obj === null || obj === undefined) return '';
  try {
    return JSON.stringify(obj, null, 2);
  } catch {
    return String(obj);
  }
};

/**
 * JSON 콘텐츠가 유효한지 확인하는 함수
 */
export const isValidJsonContent = (
  content: string | Record<string, any>
): boolean => {
  let text = '';

  if (typeof content === 'string') {
    text = content;
  } else if (content && typeof content === 'object' && content.text) {
    text = content.text;
  } else {
    return false;
  }

  // 빈 문자열은 JSON이 아님
  if (!text.trim()) {
    return false;
  }

  // JSON 형태의 데이터인지 확인
  try {
    const parsed = JSON.parse(text);
    return typeof parsed === 'object' && parsed !== null;
  } catch {
    return false;
  }
};

/**
 * JSON 데이터를 읽기 쉬운 마크다운 형태로 변환하는 함수
 *
 * @param data - 변환할 JSON 데이터
 * @returns 마크다운 형태로 변환된 문자열
 */
export const convertJsonToMarkdown = (data: any): string => {
  if (typeof data === 'string') {
    // JSON 문자열인 경우 파싱 시도
    try {
      const parsed = JSON.parse(data);
      return convertJsonToMarkdown(parsed);
    } catch {
      // JSON이 아닌 일반 문자열인 경우 그대로 반환
      return data;
    }
  }

  if (!data || typeof data !== 'object') {
    return String(data);
  }

  // JSON 객체를 마크다운으로 변환
  let markdown = '';

  try {
    // 배열인 경우
    if (Array.isArray(data)) {
      markdown += '# Data List\n\n';
      data.forEach((item, index) => {
        markdown += `## Item ${index + 1}\n\n`;
        markdown += convertJsonToMarkdown(item);
        markdown += '\n';
      });
      return markdown;
    }

    // 객체의 키-값을 마크다운 형태로 변환
    Object.entries(data).forEach(([key, value]) => {
      // 키를 제목으로 변환 (snake_case, camelCase를 읽기 쉽게)
      const formattedKey = key
        .replace(/_/g, ' ')
        .replace(/([A-Z])/g, ' $1')
        .replace(/^./, str => str.toUpperCase())
        .trim();

      markdown += `## ${formattedKey}\n\n`;

      if (typeof value === 'string') {
        // 문자열 값은 그대로 표시
        markdown += `${value}\n\n`;
      } else if (Array.isArray(value)) {
        // 배열은 리스트 형태로 표시
        if (value.length === 0) {
          markdown += '*(비어있음)*\n\n';
        } else {
          value.forEach(item => {
            if (typeof item === 'string') {
              markdown += `- ${item}\n`;
            } else if (typeof item === 'object' && item !== null) {
              markdown += `- ${JSON.stringify(item, null, 2)}\n`;
            } else {
              markdown += `- ${item}\n`;
            }
          });
          markdown += '\n';
        }
      } else if (typeof value === 'object' && value !== null) {
        // 중첩된 객체는 코드 블록으로 표시
        markdown += '```json\n';
        markdown += JSON.stringify(value, null, 2);
        markdown += '\n```\n\n';
      } else if (typeof value === 'boolean') {
        // 불린 값을 읽기 쉽게 표시
        markdown += `${value ? '✅ Yes' : '❌ No'}\n\n`;
      } else if (typeof value === 'number') {
        // 숫자 값 표시
        markdown += `\`${value}\`\n\n`;
      } else {
        // 기타 값들
        markdown += `${value}\n\n`;
      }
    });

    return markdown || '# Empty Data\n\n처리 결과가 비어있습니다.';
  } catch (error) {
    // 변환 실패시 원본 JSON을 코드 블록으로 반환
    return '# JSON Data\n\n```json\n' + safeStringify(data) + '\n```';
  }
};

/**
 * 콘텐츠 타입을 확인하고 적절한 처리를 결정하는 함수
 */
export const getContentType = (
  content: string | Record<string, any>
): 'markdown' | 'json' | 'text' => {
  let text = '';

  if (typeof content === 'string') {
    text = content;
  } else if (content && typeof content === 'object' && content.text) {
    text = content.text;
  } else {
    return 'text';
  }

  // 빈 문자열
  if (!text.trim()) {
    return 'text';
  }

  // JSON 형태 확인
  try {
    const parsed = JSON.parse(text);
    if (typeof parsed === 'object' && parsed !== null) {
      return 'json';
    }
  } catch {
    // JSON이 아닌 경우 계속 진행
  }

  // 마크다운 특징적인 패턴 확인
  const markdownPatterns = [
    /^#{1,6}\s+.+$/m, // 헤더
    /^\*\*.*\*\*$/m, // 볼드
    /^\*.*\*$/m, // 이탤릭
    /^-\s+.+$/m, // 리스트
    /^\d+\.\s+.+$/m, // 순서 리스트
    /^```[\s\S]*```$/m, // 코드 블록
    /^\[.*\]\(.*\)$/m, // 링크
    /^>\s+.+$/m, // 인용
  ];

  const hasMarkdownFeatures = markdownPatterns.some(pattern =>
    pattern.test(text)
  );

  if (hasMarkdownFeatures) {
    return 'markdown';
  }

  // 기본적으로는 텍스트로 처리 (CommonMark 명세에 따라 일반 텍스트도 유효한 마크다운)
  return 'text';
};

# 🐛 마크다운 에디터에서 헤더 없는 일반 텍스트를 마크다운으로 인식하지 못하는 문제

## 📋 문제 설명 (Problem Description)

Context Hub의 마크다운 에디터에서 헤더(`#`, `##` 등)를 포함하지 않고 일반 텍스트만 입력할 경우, "Not a Markdown Document"라는 메시지와 함께 마크다운 문서로 인식하지 못하는 문제가 발생합니다.

## 🔄 재현 단계 (Steps to Reproduce)

1. Context Hub 마크다운 에디터 열기
2. 헤더 없이 일반 텍스트만 입력
   ```
   이것은 일반 텍스트입니다.
   마크다운 헤더가 없습니다.
   하지만 여전히 유효한 마크다운입니다.
   ```
3. 프리뷰 또는 저장 시도

## ✅ 예상 동작 (Expected Behavior)

- 헤더가 없는 일반 텍스트도 유효한 마크다운으로 인식되어야 함
- 일반 텍스트는 `<p>` 태그로 렌더링되어 정상적으로 표시되어야 함
- 마크다운 프리뷰가 정상적으로 작동해야 함

## ❌ 실제 동작 (Actual Behavior)

- "Not a Markdown Document" 오류 메시지 표시
- "This content doesn't appear to be in Markdown format." 메시지 출력
- "View Raw Content" 버튼만 표시됨
- 마크다운 프리뷰가 작동하지 않음

## 🖼️ 스크린샷 (Screenshots)

![마크다운 인식 오류](스크린샷_첨부_예정)

- 에디터에서 일반 텍스트 입력 시 나타나는 오류 화면

## 🔧 기술적 분석 (Technical Analysis)

### 가능한 원인

1. **마크다운 검증 로직 문제**: 헤더 존재 여부로만 마크다운 유효성을 판단
2. **MIME 타입 검증 오류**: 파일 형식 검증에서 마크다운 패턴 매칭 실패
3. **프론트엔드 렌더링 조건**: 특정 마크다운 요소가 없을 때 렌더링 실패

### 관련 컴포넌트

- `MarkdownViewer.tsx` - 마크다운 렌더링 컴포넌트
- `DocumentUploader.tsx` - 파일 업로드 및 검증
- `ToastEditor.tsx` - 마크다운 에디터 컴포넌트

## 💡 제안 해결 방안 (Proposed Solutions)

### 1. 마크다운 검증 로직 개선

```typescript
// 현재 (추정)
const isMarkdown = content.includes('#') || content.includes('##');

// 개선안
const isMarkdown = (content: string) => {
  // 빈 문자열이 아니면 기본적으로 마크다운으로 처리
  if (!content.trim()) return false;

  // 마크다운 특수문법 체크 (선택적)
  const markdownPatterns = [
    /^#{1,6}\s/, // 헤더
    /\*\*.*\*\*/, // 볼드
    /\*.*\*/, // 이탤릭
    /`.*`/, // 인라인 코드
    /^[-*+]\s/, // 리스트
    /^\d+\.\s/, // 숫자 리스트
  ];

  // 패턴이 하나라도 있으면 마크다운, 없어도 일반 텍스트로 처리
  return true; // 모든 텍스트를 마크다운으로 처리
};
```

### 2. 렌더링 폴백 처리

```typescript
const renderMarkdown = (content: string) => {
  try {
    return markdownParser(content);
  } catch (error) {
    // 파싱 실패 시 일반 텍스트로 처리
    return `<p>${content}</p>`;
  }
};
```

### 3. 사용자 경험 개선

- "Not a Markdown Document" 메시지 제거
- 일반 텍스트도 마크다운 프리뷰로 표시
- 필요시 "Plain Text" 모드 제공

## 🎯 우선순위 (Priority)

**Medium** - 사용자 경험에 영향을 주지만 핵심 기능은 작동

## 🏷️ 라벨 (Labels)

- `bug` - 버그 수정
- `frontend` - 프론트엔드 관련
- `markdown` - 마크다운 관련
- `ux` - 사용자 경험
- `editor` - 에디터 컴포넌트

## ✅ 완료 조건 (Definition of Done)

- [ ] 헤더 없는 일반 텍스트가 정상적으로 마크다운으로 인식됨
- [ ] 일반 텍스트가 `<p>` 태그로 렌더링됨
- [ ] "Not a Markdown Document" 오류 메시지 제거
- [ ] 기존 마크다운 기능에 영향 없음
- [ ] 단위 테스트 추가
- [ ] E2E 테스트로 검증

## 📚 관련 이슈 (Related Issues)

- 마크다운 에디터 관련 이슈들 연결 예정

## 🔗 참고 자료 (References)

- [CommonMark Spec](https://commonmark.org/) - 마크다운 표준 명세
- [GitHub Flavored Markdown](https://github.github.com/gfm/) - GitHub 마크다운 확장

---

**담당자**: Frontend Team  
**마일스톤**: v1.1 Editor Improvements  
**예상 작업 시간**: 2-4 시간

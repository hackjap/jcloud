# 가이드

MkDocs Material을 효과적으로 사용하기 위한 실용적인 가이드 모음입니다.

## 가이드 종류

### [튜토리얼](./tutorials/)

- 단계별 학습 과정
- 실습 중심의 내용
- 초보자부터 고급자까지

### [모범 사례](best-practices.md)

- 문서 작성 베스트 프랙티스
- 프로젝트 구조화 방법
- 성능 최적화 팁

### [팁과 요령](tips.md)

- 시간 절약 팁
- 숨겨진 기능들
- 생산성 향상 방법

### [문제 해결](troubleshooting.md)

- 자주 발생하는 문제들
- 해결 방법 모음
- 디버깅 가이드

## 빠른 시작

### 1. 프로젝트 설정

```bash
mkdocs new my-docs
cd my-docs
```

### 2. Material 테마 설치

```bash
pip install mkdocs-material
```

### 3. 설정 파일 수정

```yaml
theme:
  name: material
```

### 4. 개발 서버 실행

```bash
mkdocs serve
```

## 학습 경로

### 초보자

1. [기본 설정](../setup/basic.md) 익히기
2. [Markdown 문법](../reference/examples.md#기본-markdown) 학습
3. [첫 문서](../tutorials/first-docs.md) 작성해보기

### 중급자

1. [고급 설정](../setup/advanced.md) 탐색
2. [테마 커스터마이징](../setup/theming.md) 시도
3. [플러그인](../plugins/) 활용

### 고급자

1. [커스텀 테마](../customization/) 개발
2. [CI/CD 파이프라인](../deployment/) 구축
3. [성능 최적화](../optimization/) 적용

!!! tip "추천"
단계별로 차근차근 따라하면서 실습해보세요. 이론만으로는 한계가 있습니다!

# 문서 사이트 구축

MkDocs Material을 사용하여 전문적인 문서 사이트를 구축하는 완전한 가이드입니다.

## 프로젝트 개요

### 목표

- 사용자 친화적인 문서 사이트 구축
- 검색 최적화 및 접근성 확보
- 자동화된 배포 및 업데이트 시스템
- 다양한 콘텐츠 형태 지원

### 대상 사용자

- 제품 사용자
- 개발자
- 지원팀
- 파트너사

## 1단계: 기본 구조 설계

### 정보 아키텍처

```
문서 사이트
├── 시작하기
│   ├── 빠른 시작
│   ├── 설치 가이드
│   └── 첫 번째 프로젝트
├── 사용자 가이드
│   ├── 기본 기능
│   ├── 고급 기능
│   └── 모범 사례
├── 개발자 문서
│   ├── API 참조
│   ├── SDK 가이드
│   └── 통합 예제
├── 지원
│   ├── FAQ
│   ├── 문제 해결
│   └── 연락처
└── 릴리즈 노트
```

### 초기 설정

```yaml
# mkdocs.yml
site_name: 제품 문서
site_description: 포괄적인 제품 사용 가이드
site_author: 문서팀
site_url: https://docs.example.com

theme:
  name: material
  language: ko
  logo: assets/logo.png
  favicon: assets/favicon.ico

  palette:
    # 라이트 모드
    - media: '(prefers-color-scheme: light)'
      scheme: default
      primary: blue
      accent: blue
      toggle:
        icon: material/brightness-7
        name: 다크 모드로 전환

    # 다크 모드
    - media: '(prefers-color-scheme: dark)'
      scheme: slate
      primary: blue
      accent: blue
      toggle:
        icon: material/brightness-4
        name: 라이트 모드로 전환

  features:
    - navigation.tabs
    - navigation.sections
    - navigation.expand
    - navigation.top
    - navigation.footer
    - search.highlight
    - search.share
    - content.code.copy
    - content.code.annotate
    - content.tabs.link

plugins:
  - search:
      lang: ko
  - git-revision-date-localized:
      enable_creation_date: true
      type: datetime
  - minify:
      minify_html: true

markdown_extensions:
  - admonition
  - pymdownx.details
  - pymdownx.superfences:
      custom_fences:
        - name: mermaid
          class: mermaid
          format: !!python/name:pymdownx.superfences.fence_code_format
  - pymdownx.tabbed:
      alternate_style: true
  - attr_list
  - md_in_html
  - tables
  - footnotes

extra:
  social:
    - icon: fontawesome/brands/github
      link: https://github.com/company
    - icon: fontawesome/brands/twitter
      link: https://twitter.com/company

  analytics:
    provider: google
    property: G-XXXXXXXXXX
```

## 2단계: 콘텐츠 구조화

### 시작하기 섹션

````markdown
# 빠른 시작

이 가이드를 따라하면 5분 안에 제품을 사용할 수 있습니다.

## 1단계: 계정 생성

1. [가입 페이지](https://example.com/signup)에 접속하세요
2. 이메일 주소를 입력하세요
3. 비밀번호를 설정하세요
4. 이메일 인증을 완료하세요

!!! tip "팁"
Google 또는 GitHub 계정으로 빠르게 가입할 수 있습니다.

## 2단계: 첫 번째 프로젝트 생성

=== "웹 인터페이스" 1. 대시보드에서 "새 프로젝트" 클릭 2. 프로젝트 이름 입력 3. 템플릿 선택 4. "생성" 버튼 클릭

=== "CLI"
```bash # CLI 설치
npm install -g @company/cli

    # 로그인
    company login

    # 프로젝트 생성
    company create my-project
    ```

=== "API"
```python
import requests

    # 프로젝트 생성
    response = requests.post(
        "https://api.example.com/projects",
        headers={"Authorization": "Bearer YOUR_TOKEN"},
        json={"name": "my-project", "template": "basic"}
    )
    ```

## 3단계: 기본 설정

<!-- 계속... -->
````

### 사용자 가이드 예제

````markdown
# 기본 기능

제품의 핵심 기능들을 단계별로 설명합니다.

## 대시보드 사용법

대시보드는 프로젝트의 전체 현황을 한눈에 볼 수 있는 중앙 허브입니다.

### 주요 섹션

#### 1. 프로젝트 개요

- **상태**: 현재 프로젝트 상태
- **진행률**: 전체 작업 진행률
- **팀원**: 참여 중인 팀원 수

#### 2. 최근 활동

최근 24시간 내 주요 활동들이 표시됩니다:

- 새로운 작업 생성
- 상태 변경
- 댓글 및 피드백

#### 3. 알림 센터

중요한 알림들을 확인할 수 있습니다:

!!! warning "중요한 알림"
결제 만료, 시스템 점검 등 중요한 알림은 빨간색으로 표시됩니다.

!!! info "일반 알림"
팀 초대, 기능 업데이트 등은 파란색으로 표시됩니다.

## 작업 관리

### 작업 생성

1. 사이드바에서 "작업" 메뉴 클릭
2. "새 작업" 버튼 클릭
3. 작업 정보 입력:
   - 제목 (필수)
   - 설명
   - 담당자
   - 마감일
   - 우선순위

### 작업 상태 관리

작업은 다음 상태들로 관리됩니다:

```mermaid
stateDiagram-v2
    [*] --> 할일
    할일 --> 진행중
    진행중 --> 검토중
    검토중 --> 완료
    검토중 --> 진행중: 수정 필요
    할일 --> 보류: 일시 중단
    보류 --> 할일: 재개
    완료 --> [*]
```
````

### 작업 우선순위

| 우선순위 | 색상    | 설명              |
| -------- | ------- | ----------------- |
| 긴급     | 🔴 빨강 | 즉시 처리 필요    |
| 높음     | 🟠 주황 | 우선 처리         |
| 보통     | 🟡 노랑 | 일반적인 우선순위 |
| 낮음     | 🟢 초록 | 여유 있을 때 처리 |

## 협업 기능

### 댓글 시스템

각 작업에 댓글을 달아 팀원들과 소통할 수 있습니다.

**마크다운 지원:**

- **굵은 글씨**
- _기울임_
- `코드`
- [링크](https://example.com)

### 파일 첨부

다음 파일 형식을 지원합니다:

- 이미지: PNG, JPG, GIF (최대 10MB)
- 문서: PDF, DOC, XLS (최대 50MB)
- 코드: TXT, JSON, CSV (최대 1MB)

### 실시간 알림

팀원들의 활동을 실시간으로 확인할 수 있습니다:

- 브라우저 알림
- 이메일 알림
- Slack 연동 (유료 플랜)

````

## 3단계: 고급 기능 구현

### 검색 최적화
```yaml
# mkdocs.yml에 추가
plugins:
  - search:
      lang: ko
      prebuild_index: true
      indexing: 'full'  # title, content 모두 인덱싱

  - awesome-pages:
      filename: .pages.yml
      collapse_single_pages: true
      strict: false

extra:
  search:
    language: 'ko'
    tokenizer: '^[\s\-\.]+$'
````

### 다국어 지원

```yaml
plugins:
  - i18n:
      default_language: ko
      languages:
        ko:
          name: 한국어
          build: true
        en:
          name: English
          build: true
          site_name: 'Product Documentation'
        ja:
          name: 日本語
          build: true
          site_name: '製品ドキュメント'

nav:
  - 홈: index.md
  - 시작하기:
      - 빠른 시작: getting-started/quickstart.md
      - 설치: getting-started/installation.md
```

### 사용자 피드백 시스템

```html
<!-- docs/feedback.html -->
<script>
  function submitFeedback(helpful) {
    const pageUrl = window.location.pathname;
    const data = {
      page: pageUrl,
      helpful: helpful,
      timestamp: new Date().toISOString(),
    };

    // 분석 도구로 데이터 전송
    gtag('event', 'feedback', {
      page_location: pageUrl,
      helpful: helpful,
    });

    // 사용자에게 감사 메시지 표시
    document.getElementById('feedback-thanks').style.display = 'block';
    document.getElementById('feedback-buttons').style.display = 'none';
  }
</script>

<div class="feedback-section">
  <h4>이 문서가 도움이 되었나요?</h4>
  <div id="feedback-buttons">
    <button onclick="submitFeedback(true)" class="btn btn-success">
      👍 도움됨
    </button>
    <button onclick="submitFeedback(false)" class="btn btn-secondary">
      👎 도움 안됨
    </button>
  </div>
  <div id="feedback-thanks" style="display: none;">
    <p>✅ 피드백 감사합니다!</p>
  </div>
</div>
```

## 4단계: 자동화 구현

### 콘텐츠 자동 업데이트

````python
# scripts/auto_update.py
import os
import requests
from datetime import datetime

class ContentUpdater:
    def __init__(self):
        self.api_base = "https://api.example.com"
        self.docs_dir = "docs"

    def update_feature_docs(self):
        """API에서 최신 기능 정보를 가져와 문서를 업데이트합니다."""

        # API에서 기능 목록 가져오기
        response = requests.get(f"{self.api_base}/features")
        features = response.json()

        # 기능 문서 생성/업데이트
        for feature in features:
            self.create_feature_doc(feature)

    def create_feature_doc(self, feature):
        """개별 기능 문서를 생성합니다."""

        doc_content = f"""# {feature['name']}

{feature['description']}

## 사용법

{feature['usage_guide']}

## 예제

```{feature['code_language']}
{feature['example_code']}
````

## 제한사항

{feature.get('limitations', '제한사항 없음')}

---

_마지막 업데이트: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}_
"""

        # 파일 저장
        filename = f"{self.docs_dir}/features/{feature['slug']}.md"
        os.makedirs(os.path.dirname(filename), exist_ok=True)

        with open(filename, 'w', encoding='utf-8') as f:
            f.write(doc_content)

        print(f"✅ {feature['name']} 문서 업데이트 완료")

# 실행

if **name** == "**main**":
updater = ContentUpdater()
updater.update_feature_docs()

````

### GitHub Actions 자동 배포
```yaml
# .github/workflows/docs.yml
name: 문서 빌드 및 배포
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
  schedule:
    - cron: '0 6 * * 1'  # 매주 월요일 오전 6시

jobs:
  update-content:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Python 설정
        uses: actions/setup-python@v4
        with:
          python-version: '3.9'

      - name: 의존성 설치
        run: |
          pip install -r requirements.txt

      - name: 콘텐츠 자동 업데이트
        env:
          API_TOKEN: ${{ secrets.API_TOKEN }}
        run: python scripts/auto_update.py

      - name: 변경사항 커밋
        run: |
          git config --local user.email "action@github.com"
          git config --local user.name "GitHub Action"
          git add -A
          git diff --staged --quiet || git commit -m "docs: 자동 콘텐츠 업데이트"
          git push

  build-and-deploy:
    needs: update-content
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
        with:
          ref: main

      - name: Python 설정
        uses: actions/setup-python@v4
        with:
          python-version: '3.9'

      - name: MkDocs 설치
        run: pip install mkdocs-material

      - name: 문서 빌드
        run: mkdocs build --strict

      - name: GitHub Pages 배포
        if: github.ref == 'refs/heads/main'
        run: mkdocs gh-deploy --force
````

## 5단계: 모니터링 및 분석

### Google Analytics 연동

```yaml
# mkdocs.yml에 추가
extra:
  analytics:
    provider: google
    property: G-XXXXXXXXXX
    feedback:
      title: 이 페이지가 도움이 되었나요?
      ratings:
        - icon: material/emoticon-happy-outline
          name: 매우 만족
          data: 5
        - icon: material/emoticon-neutral-outline
          name: 보통
          data: 3
        - icon: material/emoticon-sad-outline
          name: 불만족
          data: 1
```

### 검색 분석 스크립트

```javascript
// docs/javascripts/search-analytics.js
document.addEventListener('DOMContentLoaded', function () {
  const searchInput = document.querySelector(
    '[data-md-component="search-query"]'
  );

  if (searchInput) {
    searchInput.addEventListener('input', function () {
      const query = this.value;
      if (query.length > 2) {
        // 검색 쿼리 분석 데이터 전송
        gtag('event', 'search', {
          search_term: query,
          page_location: window.location.pathname,
        });
      }
    });
  }

  // 페이지 읽기 시간 측정
  let startTime = Date.now();
  let maxScroll = 0;

  window.addEventListener('scroll', function () {
    const scrollPercent = Math.round(
      (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100
    );
    maxScroll = Math.max(maxScroll, scrollPercent);
  });

  window.addEventListener('beforeunload', function () {
    const readingTime = Math.round((Date.now() - startTime) / 1000);

    gtag('event', 'page_reading', {
      reading_time: readingTime,
      max_scroll: maxScroll,
      page_location: window.location.pathname,
    });
  });
});
```

## 성과 측정

### 주요 지표 (KPI)

1. **사용자 참여**
   - 페이지 조회수
   - 평균 세션 시간
   - 바운스율

2. **콘텐츠 효과**
   - 검색 성공률
   - 피드백 점수
   - 가장 인기 있는 페이지

3. **기술적 성능**
   - 페이지 로딩 시간
   - 모바일 사용성 점수
   - 접근성 점수

### 개선 방안

```python
# scripts/analytics_report.py
import pandas as pd
from google.analytics.data_v1beta import BetaAnalyticsDataClient

class AnalyticsReporter:
    def generate_monthly_report(self):
        """월간 문서 사이트 성과 리포트를 생성합니다."""

        # Google Analytics 데이터 수집
        analytics_data = self.fetch_analytics_data()

        # 주요 지표 계산
        metrics = {
            'total_users': analytics_data['users'].sum(),
            'avg_session_duration': analytics_data['session_duration'].mean(),
            'bounce_rate': analytics_data['bounces'].sum() / analytics_data['sessions'].sum(),
            'top_pages': analytics_data.groupby('page')['pageviews'].sum().head(10)
        }

        # 개선 제안 생성
        recommendations = self.generate_recommendations(metrics)

        return {
            'metrics': metrics,
            'recommendations': recommendations,
            'charts': self.generate_charts(analytics_data)
        }
```

## 유지보수 계획

### 정기 업무 (주간)

- [ ] 사용자 피드백 검토
- [ ] 분석 데이터 확인
- [ ] 깨진 링크 검사
- [ ] 콘텐츠 정확성 검증

### 정기 업무 (월간)

- [ ] 성과 리포트 생성
- [ ] 인기 없는 페이지 개선
- [ ] 새로운 기능 문서 추가
- [ ] SEO 최적화 검토

### 분기별 업무

- [ ] 전체 콘텐츠 감사
- [ ] 사용자 경험 테스트
- [ ] 경쟁사 벤치마킹
- [ ] 기술 스택 업데이트

!!! success "성공 요인" - 사용자 중심의 콘텐츠 구성 - 지속적인 개선과 업데이트 - 데이터 기반 의사결정 - 팀 전체의 문서화 문화

!!! tip "다음 단계"
기본 구조가 완성되면 [API 문서화](api-docs.md)나 [팀 협업](collaboration.md) 기능을 추가해보세요.

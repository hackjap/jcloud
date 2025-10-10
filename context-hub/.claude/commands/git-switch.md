---
description: 새 작업 시작을 위한 브랜치 생성 및 환경 설정
argument-hint: [work_type] [feature_name] [work_description]
allowed-tools: Bash(git:*), Read(@CLAUDE.md), Bash(yarn:*), Bash(uv:*), Bash(test:*), Bash(grep:*), Bash(head:*), Bash(xargs:*), Bash(echo:*)
file-references: "@CLAUDE.md", "@.gitignore", "@package.json:scripts", "@apps/backend/CLAUDE.md"
---

### Goal
- 기준 브랜치에서 새 작업 브랜치를 생성하고 개발 환경을 준비하여 작업을 시작할 수 있도록 합니다.

### Prerequisites
```bash
# 환경 검증
git rev-parse --git-dir || { echo "Git 저장소가 아닙니다"; exit 1; }
git remote get-url origin  # 원격 저장소 확인
git status --porcelain | head -3  # 미커밋 변경사항 확인
test -z "$(git status --porcelain)" || { echo "오류: 커밋되지 않은 변경사항이 있습니다. 먼저 커밋하거나 스태시(stash)하세요."; exit 1; }
```

### Steps

1) **인자 수집 및 검증**
   - work_type: [feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert]
   - feature_name: 기능명 (소문자, 숫자, 하이픈, 50자 이내)
   - work_description: 작업 설명 (200자 이내)

2) **브랜치 중복 확인**
   ```bash
   [[ $feature_name =~ ^[a-z0-9-]{1,50}$ ]] || { echo "오류: feature_name은 소문자, 숫자, 하이픈만 사용 가능하며 50자 이내여야 합니다."; exit 1; }
   new_branch="${work_type}/${feature_name}"
   git show-ref --verify --quiet refs/heads/$new_branch && {
     echo "브랜치 '$new_branch'가 이미 존재합니다"; exit 1;
   }
   ```

3) **환경 정리 및 기준 브랜치 업데이트**
   ```bash
   # 병합된 로컬 브랜치 정리 (사용자 확인 후)
   git branch --merged main | grep -v main | grep -v "^\*" | xargs -p -n 1 git branch -d
   
   # 최신 main 브랜치로 전환
   git checkout main
   git fetch origin && git pull origin main
   ```

4) **새 브랜치 생성 및 환경 설정**
   ```bash
   git checkout -b $new_branch
   
   # 프로젝트별 환경 설정
   [ -f "package.json" ] && yarn install
   [ -f "apps/backend/pyproject.toml" ] && echo "백엔드 환경: cd apps/backend && uv sync"
   ```

5) **작업 가이드 표시**
   - 생성된 브랜치 정보 확인
   - 관련 가이드라인 파일 링크 (@CLAUDE.md, @apps/backend/CLAUDE.md)
   - 다음 단계 안내 (git-push 커맨드 사용법)

### Error Handling
- **Repository not found**: Git 저장소 초기화 가이드
- **Branch exists**: 대안 이름 제안 또는 기존 브랜치 상태 확인
- **Network issues**: 오프라인 모드 워크플로우 안내
- **Permission errors**: 저장소 접근 권한 점검 가이드
---
description: 개발 작업 완료 후 PR 생성까지 자동화
argument-hint: [commit_type] [work_summary] [related_issue?]
allowed-tools: Bash(git:*), Read(@.github/pull_request_template.md), mcp__github__*, Bash(gh:*)
file-references: "@.github/pull_request_template.md", "@CLAUDE.md", "@package.json:scripts"
---

### Goal
- 현재 브랜치의 변경사항을 커밋하고 메인 브랜치로 PR을 생성하여 코드 리뷰 프로세스를 시작합니다.

### Prerequisites
```bash
# 환경 검증
git branch --show-current | grep -v "^main$" || { echo "main 브랜치에서는 실행할 수 없습니다"; exit 1; }
git status --porcelain | head -5  # 변경사항 확인
git remote get-url origin  # 원격 저장소 확인
```

### Steps

1) **인자 수집 및 검증**
   - commit_type: [feat|fix|docs|style|refactor|perf|test|chore|ci|build|revert]
   - work_summary: 작업 내용 (72자 이내)
   - related_issue: 연관 이슈 번호 (선택사항, 예: #123)

2) **변경사항 커밋**
   ```bash
   git add .
   if [ -n "$related_issue" ]; then
     git commit -m "${commit_type}: ${work_summary}" -m "Closes ${related_issue}"
   else
     git commit -m "${commit_type}: ${work_summary}"
   fi
   git push origin $(git branch --show-current)
   git fetch origin main
   ```

3) **PR 생성 (우선순위 순)**
   - GitHub MCP 도구 사용: `mcp__github__create_pull_request`
   - Fallback: `gh pr create` with template from @.github/pull_request_template.md
   - Manual: 수동 생성 가이드 제공

4) **결과 확인**
   - PR URL 표시 및 검토 요청 안내
   - 오류 시 구체적인 해결 방안 제시

### Error Handling
- **No changes to commit**: `git status` 확인 후 안내
- **Push conflicts**: rebase/merge 옵션 제시  
- **PR creation fails**: 권한/네트워크 점검 가이드
- **Tool failures**: 다음 우선순위 도구로 자동 전환
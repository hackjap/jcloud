# 개발 작업 완료 후 현재 브랜치의 변경점을 메인 브랜치로 병합하기 위한 워크플로우

1. 사용자에게 원격 저장소로 반영 여부를 물어봅니다.

2. `git add .` 명령으로 변경사항을 스테이징에 업로드합니다.

3. `git commit -m "{{타입}}: [작업 내용 요약]"` 명령으로 커밋합니다.
- 타입: feat, fix, docs, style, refactor, perf, test, chore, ci, build, revert

4. `git push origin $(git branch --show-current)` 현재 브랜치의 변경점을 원격 저장소로 푸시합니다.

5. `git fetch origin main` 명령으로 메인 브랜치 최신 상태를 확인합니다.

6. Pull Request 생성합니다.
- GitHub MCP가 활성화된 경우: GitHub MCP 도구를 사용하여 PR 생성
```
제목: "[작업 내용 요약]"
본문: @.github/pull_request_template.md
Base: main, Head: 현재 브랜치
```  
- Case B: GitHub MCP가 비활성화된 경우 (Fallback): Github CLI 등으로 PR 생성
```
gh pr create \
  --title "[작업 내용 요약]" \
  --body "작업 완료된 변경사항입니다. 검토 후 병합 부탁드립니다." \
  --base main \
  --head $(git branch --show-current)
```
*PR과 관련된 이슈가 있으면 PR 내용에 해당 이슈를 태그하고 `close #N`을 추가하여 PR 병합시 같이 닫힐 수 있도록 작성합니다.

7. PR 생성이 완료되면 사용자에게 안내하고 PR 검토를 알립니다. 
*만약 PR 생성시 오류가 발생했다면 오류 내용을 알립니다.
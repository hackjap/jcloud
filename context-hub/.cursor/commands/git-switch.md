# 사용자 요구사항을 구현하기 위한 git 초기 설정

1. 사용자에게 요구사항을 물어봅니다. (예: '신규 개발, 리팩토링, 버그 수정 등').

2. `git checkout main` 및 `git pull` 명령어로 최신 코드를 받습니다.

3. `git checkout -b {{타입}}/{{기능_이름}}` 형식으로 새로운 브랜치를 생성합니다.
  - 타입: feat, fix, docs, style, refactor, perf, test, chore, ci, build, revert

4. 사용자에게 브랜치 생성 및 이동이 완료되었으며, 요구사항을 위한 작업을 시작하기를 안내합니다.
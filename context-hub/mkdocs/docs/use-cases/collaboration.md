# 팀 협업

Context Hub와 MkDocs Material을 활용하여 효과적인 팀 협업 환경을 구축하고 지식 공유를 최적화하는 방법을 설명합니다.

## Context Hub 기반 협업 시스템

### 워크스페이스 중심 팀 구성

```mermaid
graph TB
    subgraph "조직 워크스페이스"
        A[개발팀 워크스페이스] --> A1[백엔드 프로젝트]
        A --> A2[프론트엔드 프로젝트]
        A --> A3[DevOps 프로젝트]

        B[제품팀 워크스페이스] --> B1[제품 문서 프로젝트]
        B --> B2[사용자 가이드 프로젝트]
        B --> B3[API 문서 프로젝트]

        C[디자인팀 워크스페이스] --> C1[디자인 시스템 프로젝트]
        C --> C2[UI 가이드라인 프로젝트]
    end

    subgraph "공유 지식베이스"
        D[전사 공통 컨텍스트]
        E[프로젝트간 공유 컨텍스트]
        F[팀간 공유 컨텍스트]
    end

    A1 --> D
    B1 --> D
    C1 --> D
```

### 권한 기반 협업 모델

```yaml
# Context Hub 협업 권한 구조
권한_체계:
  워크스페이스_관리자:
    권한:
      - 모든 프로젝트 접근
      - 워크스페이스 설정 변경
      - 사용자 권한 관리
      - 전체 통계 조회
    책임:
      - 워크스페이스 품질 관리
      - 정책 수립 및 시행
      - 충돌 해결

  프로젝트_관리자:
    권한:
      - 해당 프로젝트 내 모든 컨텍스트 관리
      - 프로젝트 설정 변경
      - 팀원 초대 및 권한 부여
      - 프로젝트 통계 조회
    책임:
      - 프로젝트 문서 품질 유지
      - 팀원 온보딩
      - 컨텍스트 구조 설계

  기여자:
    권한:
      - 컨텍스트 생성/수정
      - 태그 추가 및 수정
      - 댓글 및 피드백 작성
      - 검색 및 조회
    책임:
      - 정확한 정보 제공
      - 일관된 스타일 유지
      - 태그 규칙 준수

  읽기_전용:
    권한:
      - 컨텍스트 조회만 가능
      - 검색 기능 사용
      - 통계 정보 조회
    사용사례:
      - 신입 사원
      - 외부 협력사
      - 임시 접근 권한
```

## 실시간 협업 기능

### 동시 편집 및 충돌 관리

```python
class CollaborativeEditingSystem:
    def __init__(self):
        self.active_editors = {}
        self.edit_locks = {}
        self.change_history = []

    async def start_collaborative_session(self, context_id, user_id):
        """협업 편집 세션을 시작합니다."""

        # 현재 편집 중인 사용자 확인
        if context_id in self.active_editors:
            current_editors = self.active_editors[context_id]

            # 다른 사용자가 편집 중인 경우 알림
            if current_editors and user_id not in current_editors:
                await self.notify_concurrent_editing(context_id, user_id, current_editors)
        else:
            self.active_editors[context_id] = []

        # 편집자 목록에 추가
        self.active_editors[context_id].append(user_id)

        # 실시간 변경사항 스트림 시작
        await self.start_change_stream(context_id, user_id)

        return {
            "session_id": f"{context_id}_{user_id}",
            "current_editors": self.active_editors[context_id],
            "edit_mode": "collaborative"
        }

    async def handle_concurrent_edit(self, context_id, user_id, changes):
        """동시 편집 상황을 처리합니다."""

        # 변경사항 타임스탬프 확인
        latest_version = await self.get_latest_version(context_id)

        if changes["base_version"] != latest_version:
            # 충돌 감지 - 3-way 머지 시도
            merge_result = await self.three_way_merge(
                base=changes["base_version"],
                local=changes["content"],
                remote=latest_version
            )

            if merge_result["conflicts"]:
                # 충돌 해결 UI 표시
                return {
                    "status": "conflict",
                    "conflicts": merge_result["conflicts"],
                    "suggested_resolution": merge_result["suggested"]
                }
            else:
                # 자동 머지 성공
                await self.apply_merged_changes(context_id, merge_result["merged"])
                return {
                    "status": "auto_merged",
                    "merged_content": merge_result["merged"]
                }
        else:
            # 충돌 없음 - 변경사항 직접 적용
            await self.apply_changes(context_id, changes)
            return {
                "status": "applied",
                "new_version": await self.get_latest_version(context_id)
            }

    async def broadcast_changes(self, context_id, changes, exclude_user=None):
        """변경사항을 다른 편집자들에게 실시간 전파합니다."""

        active_editors = self.active_editors.get(context_id, [])

        for editor_id in active_editors:
            if editor_id != exclude_user:
                await self.send_change_notification(editor_id, {
                    "context_id": context_id,
                    "changes": changes,
                    "timestamp": datetime.now().isoformat(),
                    "author": exclude_user
                })
```

### 실시간 코멘트 시스템

```python
class RealtimeCommentSystem:
    def __init__(self):
        self.comment_streams = {}

    async def add_comment(self, context_id, user_id, comment_data):
        """컨텍스트에 코멘트를 추가합니다."""

        comment = {
            "id": str(uuid.uuid4()),
            "context_id": context_id,
            "user_id": user_id,
            "content": comment_data["content"],
            "position": comment_data.get("position"),  # 특정 라인/섹션
            "type": comment_data.get("type", "general"),  # general, suggestion, question
            "created_at": datetime.now().isoformat(),
            "resolved": False,
            "replies": []
        }

        # 데이터베이스에 저장
        await self.save_comment(comment)

        # 실시간 알림
        await self.broadcast_comment(context_id, comment)

        # 멘션된 사용자들에게 알림
        mentioned_users = self.extract_mentions(comment["content"])
        for mentioned_user in mentioned_users:
            await self.send_mention_notification(mentioned_user, comment)

        return comment

    async def add_reply(self, comment_id, user_id, reply_content):
        """코멘트에 답글을 추가합니다."""

        reply = {
            "id": str(uuid.uuid4()),
            "comment_id": comment_id,
            "user_id": user_id,
            "content": reply_content,
            "created_at": datetime.now().isoformat()
        }

        # 원본 코멘트에 답글 추가
        await self.add_reply_to_comment(comment_id, reply)

        # 실시간 알림
        original_comment = await self.get_comment(comment_id)
        await self.broadcast_reply(original_comment["context_id"], comment_id, reply)

        return reply

    async def resolve_comment(self, comment_id, user_id):
        """코멘트를 해결됨으로 표시합니다."""

        comment = await self.get_comment(comment_id)

        # 권한 확인 (코멘트 작성자 또는 프로젝트 관리자)
        if not await self.can_resolve_comment(user_id, comment):
            raise PermissionError("코멘트 해결 권한이 없습니다")

        # 해결됨으로 표시
        await self.mark_comment_resolved(comment_id, user_id)

        # 실시간 업데이트
        await self.broadcast_comment_resolution(comment["context_id"], comment_id)
```

## 지식 공유 워크플로우

### 컨텍스트 라이프사이클 관리

```mermaid
stateDiagram-v2
    [*] --> 초안작성
    초안작성 --> 내부검토: 작성완료
    내부검토 --> 초안작성: 수정요청
    내부검토 --> 팀검토: 내부승인
    팀검토 --> 내부검토: 팀수정요청
    팀검토 --> 게시됨: 팀승인
    게시됨 --> 업데이트중: 개선요청
    업데이트중 --> 내부검토: 수정완료
    게시됨 --> 아카이브: 만료/사용중단
    아카이브 --> [*]
```

### 품질 보증 프로세스

```python
class QualityAssuranceWorkflow:
    def __init__(self):
        self.review_stages = [
            "technical_review",    # 기술적 정확성 검토
            "content_review",      # 내용 품질 검토
            "style_review",        # 스타일 가이드 준수 검토
            "accessibility_review" # 접근성 검토
        ]

    async def submit_for_review(self, context_id, author_id):
        """컨텍스트를 검토 프로세스에 제출합니다."""

        # 기본 품질 검사
        quality_check = await self.run_automated_quality_check(context_id)

        if quality_check["score"] < 70:
            return {
                "status": "rejected",
                "reason": "자동 품질 검사 미통과",
                "issues": quality_check["issues"],
                "required_fixes": quality_check["required_fixes"]
            }

        # 검토 워크플로우 시작
        review_session = {
            "context_id": context_id,
            "author_id": author_id,
            "created_at": datetime.now().isoformat(),
            "current_stage": 0,
            "reviewers": await self.assign_reviewers(context_id),
            "status": "in_review"
        }

        await self.save_review_session(review_session)

        # 첫 번째 검토자에게 알림
        await self.notify_reviewer(
            review_session["reviewers"][0],
            context_id,
            "technical_review"
        )

        return {
            "status": "submitted",
            "review_id": review_session["id"],
            "estimated_completion": self.estimate_review_time(context_id)
        }

    async def complete_review_stage(self, review_id, reviewer_id, feedback):
        """검토 단계를 완료합니다."""

        review_session = await self.get_review_session(review_id)
        current_stage = review_session["current_stage"]

        # 검토 피드백 저장
        review_feedback = {
            "stage": self.review_stages[current_stage],
            "reviewer_id": reviewer_id,
            "status": feedback["status"],  # approved, needs_changes, rejected
            "comments": feedback["comments"],
            "suggestions": feedback.get("suggestions", []),
            "completed_at": datetime.now().isoformat()
        }

        await self.save_review_feedback(review_id, review_feedback)

        if feedback["status"] == "approved":
            # 다음 단계로 진행
            if current_stage + 1 < len(self.review_stages):
                await self.advance_to_next_stage(review_id)
            else:
                # 모든 검토 완료 - 게시 승인
                await self.approve_for_publication(review_session["context_id"])
        else:
            # 수정 필요 - 작성자에게 반려
            await self.return_for_revision(review_session["context_id"], review_feedback)
```

### 팀별 전문성 활용

```python
class ExpertiseBasedReview:
    def __init__(self):
        self.expertise_map = {
            "backend": ["api", "database", "server", "microservice"],
            "frontend": ["ui", "ux", "react", "vue", "javascript"],
            "devops": ["docker", "kubernetes", "ci-cd", "deployment"],
            "security": ["authentication", "authorization", "encryption"],
            "architecture": ["system-design", "scalability", "performance"]
        }

    async def assign_expert_reviewers(self, context_id):
        """컨텍스트 내용에 따라 전문가 검토자를 자동 배정합니다."""

        context = await self.get_context(context_id)

        # 컨텍스트 내용에서 기술 키워드 추출
        tech_keywords = self.extract_technical_keywords(context["content"])
        tags = context.get("tags", [])

        # 필요한 전문성 영역 식별
        required_expertise = []
        for expertise, keywords in self.expertise_map.items():
            if any(keyword in tech_keywords + tags for keyword in keywords):
                required_expertise.append(expertise)

        # 각 전문성 영역에서 검토자 선정
        assigned_reviewers = []
        for expertise in required_expertise:
            expert = await self.find_available_expert(expertise, context_id)
            if expert:
                assigned_reviewers.append({
                    "user_id": expert["user_id"],
                    "expertise": expertise,
                    "estimated_time": expert["estimated_review_time"]
                })

        return assigned_reviewers

    async def suggest_knowledge_sharing(self, context_id):
        """관련 전문가들에게 지식 공유를 제안합니다."""

        context = await self.get_context(context_id)

        # 유사한 주제의 전문가 찾기
        similar_contexts = await self.find_similar_contexts(context_id)
        expert_suggestions = []

        for similar_context in similar_contexts:
            # 해당 컨텍스트의 기여자들 확인
            contributors = await self.get_context_contributors(similar_context["id"])

            for contributor in contributors:
                if contributor["contribution_quality"] > 8.0:  # 고품질 기여자
                    expert_suggestions.append({
                        "expert_id": contributor["user_id"],
                        "relevant_context": similar_context["name"],
                        "expertise_score": contributor["contribution_quality"],
                        "suggestion_reason": "유사 주제의 고품질 컨텍스트 기여"
                    })

        # 전문가들에게 기여 요청
        for suggestion in expert_suggestions[:3]:  # 상위 3명만
            await self.send_knowledge_sharing_invitation(
                suggestion["expert_id"],
                context_id,
                suggestion
            )
```

## 협업 효율성 도구

### 자동 태그 추천 시스템

```python
class CollaborativeTaggingSystem:
    def __init__(self):
        self.tag_patterns = {}
        self.team_preferences = {}

    async def suggest_tags(self, context_content, project_id, author_id):
        """컨텍스트 내용과 팀 선호도를 기반으로 태그를 추천합니다."""

        suggestions = {
            "content_based": [],
            "team_patterns": [],
            "similar_contexts": [],
            "mandatory": []
        }

        # 1. 내용 기반 태그 추천
        content_tags = await self.analyze_content_for_tags(context_content)
        suggestions["content_based"] = content_tags

        # 2. 팀 패턴 기반 추천
        team_patterns = await self.get_team_tagging_patterns(project_id)
        pattern_tags = self.match_content_to_patterns(context_content, team_patterns)
        suggestions["team_patterns"] = pattern_tags

        # 3. 유사 컨텍스트 태그 참조
        similar_contexts = await self.find_similar_contexts(context_content)
        similar_tags = self.extract_common_tags(similar_contexts)
        suggestions["similar_contexts"] = similar_tags

        # 4. 프로젝트 필수 태그 확인
        mandatory_tags = await self.get_mandatory_tags(project_id)
        suggestions["mandatory"] = mandatory_tags

        return {
            "suggestions": suggestions,
            "confidence_scores": self.calculate_confidence_scores(suggestions),
            "usage_statistics": await self.get_tag_usage_stats(project_id)
        }

    async def learn_from_user_selection(self, context_id, suggested_tags, selected_tags, user_id):
        """사용자의 태그 선택을 학습하여 추천 정확도를 향상합니다."""

        learning_data = {
            "context_id": context_id,
            "user_id": user_id,
            "suggested": suggested_tags,
            "selected": selected_tags,
            "accuracy": len(set(suggested_tags) & set(selected_tags)) / len(suggested_tags),
            "timestamp": datetime.now().isoformat()
        }

        # 개인 선호도 학습
        await self.update_user_preferences(user_id, learning_data)

        # 팀 패턴 학습
        project_id = await self.get_context_project(context_id)
        await self.update_team_patterns(project_id, learning_data)
```

### 실시간 진행 상황 추적

```python
class CollaborationDashboard:
    def __init__(self):
        self.active_sessions = {}

    async def get_team_activity_dashboard(self, project_id):
        """팀 활동 대시보드 데이터를 생성합니다."""

        dashboard_data = {
            "active_sessions": await self.get_active_editing_sessions(project_id),
            "recent_contributions": await self.get_recent_contributions(project_id),
            "pending_reviews": await self.get_pending_reviews(project_id),
            "quality_metrics": await self.get_quality_metrics(project_id),
            "collaboration_stats": await self.get_collaboration_stats(project_id)
        }

        return dashboard_data

    async def get_active_editing_sessions(self, project_id):
        """현재 활성 편집 세션들을 조회합니다."""

        active_sessions = []
        project_contexts = await self.get_project_contexts(project_id)

        for context in project_contexts:
            if context["id"] in self.active_sessions:
                session_info = self.active_sessions[context["id"]]
                active_sessions.append({
                    "context_id": context["id"],
                    "context_name": context["name"],
                    "editors": session_info["editors"],
                    "started_at": session_info["started_at"],
                    "last_activity": session_info["last_activity"]
                })

        return active_sessions

    async def get_collaboration_stats(self, project_id):
        """협업 통계를 생성합니다."""

        # 최근 30일 데이터
        end_date = datetime.now()
        start_date = end_date - timedelta(days=30)

        stats = {
            "total_contributions": await self.count_contributions(project_id, start_date, end_date),
            "active_contributors": await self.count_active_contributors(project_id, start_date, end_date),
            "average_review_time": await self.calculate_average_review_time(project_id, start_date, end_date),
            "collaboration_score": await self.calculate_collaboration_score(project_id),
            "knowledge_sharing_rate": await self.calculate_knowledge_sharing_rate(project_id)
        }

        return stats
```

## 협업 모범 사례

### 효과적인 컨텍스트 작성 가이드

```yaml
# 팀 협업을 위한 컨텍스트 작성 원칙
작성_원칙:
  명확성:
    - 제목은 내용을 정확히 반영
    - 첫 문단에 핵심 내용 요약
    - 기술 용어는 일관되게 사용
    - 예제는 실제 프로젝트 기반

  완성도:
    - 필수 정보 누락 방지 체크리스트 활용
    - 관련 컨텍스트 링크 제공
    - 업데이트 날짜 명시
    - 검증 가능한 정보만 포함

  협업성:
    - 수정 이력 명확히 기록
    - 변경 사유 설명
    - 영향받는 팀/프로젝트 태그
    - 후속 작업 필요사항 명시

  접근성:
    - 초보자도 이해할 수 있는 설명
    - 단계별 가이드 제공
    - 문제 해결 섹션 포함
    - 다양한 사용 사례 커버
```

### 코드 리뷰와 문서 리뷰 통합

```python
class IntegratedReviewSystem:
    def __init__(self):
        self.code_review_api = CodeReviewAPI()
        self.doc_review_api = DocumentReviewAPI()

    async def create_integrated_review(self, pull_request_id, related_contexts):
        """코드 변경과 관련 문서를 함께 리뷰합니다."""

        # Pull Request 정보 가져오기
        pr_info = await self.code_review_api.get_pull_request(pull_request_id)

        # 관련 컨텍스트들 식별
        if not related_contexts:
            related_contexts = await self.identify_related_contexts(pr_info)

        # 통합 리뷰 세션 생성
        review_session = {
            "id": str(uuid.uuid4()),
            "type": "integrated",
            "pull_request_id": pull_request_id,
            "related_contexts": related_contexts,
            "created_at": datetime.now().isoformat(),
            "status": "pending"
        }

        # 코드와 문서 변경사항 분석
        code_changes = await self.analyze_code_changes(pr_info)
        doc_impacts = await self.analyze_documentation_impacts(
            code_changes,
            related_contexts
        )

        # 리뷰어에게 통합 리뷰 요청
        review_request = {
            "session_id": review_session["id"],
            "code_changes": code_changes,
            "documentation_impacts": doc_impacts,
            "review_checklist": await self.generate_review_checklist(
                code_changes,
                doc_impacts
            )
        }

        await self.notify_integrated_reviewers(review_request)

        return review_session

    async def sync_review_decisions(self, session_id, decisions):
        """코드 리뷰와 문서 리뷰 결정을 동기화합니다."""

        session = await self.get_review_session(session_id)

        # 코드 리뷰 결정 적용
        if "code_approved" in decisions:
            await self.code_review_api.approve_pull_request(
                session["pull_request_id"]
            )

        # 문서 업데이트 자동 실행
        if "auto_update_docs" in decisions:
            for context_id in session["related_contexts"]:
                await self.auto_update_context(
                    context_id,
                    session["pull_request_id"]
                )

        # 추가 문서 작업 티켓 생성
        if "create_doc_tasks" in decisions:
            doc_tasks = await self.create_documentation_tasks(
                session["pull_request_id"],
                decisions["create_doc_tasks"]
            )

            return {
                "status": "completed",
                "created_tasks": doc_tasks
            }
```

### 온보딩 프로세스 자동화

```python
class TeamOnboardingAutomation:
    def __init__(self):
        self.onboarding_templates = {}

    async def create_onboarding_plan(self, new_member_id, team_role):
        """새 팀원을 위한 맞춤형 온보딩 계획을 생성합니다."""

        # 역할별 필수 지식 컨텍스트 식별
        essential_contexts = await self.get_essential_contexts_for_role(team_role)

        # 개인별 학습 속도 고려
        learning_profile = await self.assess_learning_profile(new_member_id)

        # 온보딩 계획 생성
        onboarding_plan = {
            "member_id": new_member_id,
            "role": team_role,
            "estimated_duration": self.calculate_onboarding_duration(
                essential_contexts,
                learning_profile
            ),
            "phases": [
                {
                    "phase": 1,
                    "title": "기본 개념 이해",
                    "duration_days": 3,
                    "contexts": essential_contexts["foundation"],
                    "activities": ["read", "quiz", "discussion"]
                },
                {
                    "phase": 2,
                    "title": "실무 지식 습득",
                    "duration_days": 7,
                    "contexts": essential_contexts["practical"],
                    "activities": ["hands-on", "shadowing", "mini-project"]
                },
                {
                    "phase": 3,
                    "title": "팀 프로세스 익히기",
                    "duration_days": 5,
                    "contexts": essential_contexts["process"],
                    "activities": ["workflow", "collaboration", "review"]
                }
            ]
        }

        # 멘토 배정
        mentor = await self.assign_mentor(new_member_id, team_role)
        onboarding_plan["mentor"] = mentor

        # 진행 상황 추적 설정
        await self.setup_progress_tracking(onboarding_plan)

        return onboarding_plan

    async def track_onboarding_progress(self, member_id):
        """온보딩 진행 상황을 추적하고 필요시 조정합니다."""

        plan = await self.get_onboarding_plan(member_id)
        current_progress = await self.get_member_progress(member_id)

        # 진행 속도 분석
        progress_analysis = {
            "completion_rate": current_progress["completed"] / current_progress["total"],
            "time_spent": current_progress["time_spent"],
            "difficulty_areas": current_progress["struggling_topics"],
            "accelerated_areas": current_progress["quick_mastery_topics"]
        }

        # 계획 조정 제안
        adjustments = []

        if progress_analysis["completion_rate"] < 0.6:
            # 진행이 느린 경우
            adjustments.append({
                "type": "extend_timeline",
                "reason": "추가 학습 시간 필요",
                "adjustment": "+2 days"
            })

            # 추가 지원 제안
            adjustments.append({
                "type": "additional_support",
                "reason": "어려움을 겪는 영역 지원",
                "support": "1:1 멘토링 세션 추가"
            })

        elif progress_analysis["completion_rate"] > 0.9:
            # 빠른 진행의 경우
            adjustments.append({
                "type": "accelerate",
                "reason": "빠른 학습 속도",
                "adjustment": "고급 주제 조기 도입"
            })

        return {
            "progress": progress_analysis,
            "adjustments": adjustments,
            "next_milestones": await self.get_next_milestones(member_id)
        }
```

## 성과 측정 및 개선

### 협업 지표 정의

```python
class CollaborationMetrics:
    def __init__(self):
        self.metrics_config = {
            "knowledge_sharing_rate": {
                "formula": "new_contexts_created / team_size / time_period",
                "target": 2.0,  # 인당 월 2개 컨텍스트
                "weight": 0.3
            },
            "cross_team_collaboration": {
                "formula": "cross_team_context_references / total_contexts",
                "target": 0.2,  # 20% 이상
                "weight": 0.2
            },
            "review_participation": {
                "formula": "members_participated_in_reviews / total_members",
                "target": 0.8,  # 80% 이상
                "weight": 0.25
            },
            "knowledge_reuse": {
                "formula": "context_references / total_contexts",
                "target": 3.0,  # 컨텍스트당 평균 3회 이상 참조
                "weight": 0.25
            }
        }

    async def calculate_team_collaboration_score(self, team_id, time_period_days=30):
        """팀 협업 점수를 계산합니다."""

        end_date = datetime.now()
        start_date = end_date - timedelta(days=time_period_days)

        raw_metrics = {}
        weighted_scores = {}

        for metric_name, config in self.metrics_config.items():
            # 원시 데이터 수집
            raw_value = await self.collect_metric_data(
                metric_name,
                team_id,
                start_date,
                end_date
            )
            raw_metrics[metric_name] = raw_value

            # 정규화 점수 계산 (0-100)
            normalized_score = min(100, (raw_value / config["target"]) * 100)

            # 가중치 적용
            weighted_scores[metric_name] = normalized_score * config["weight"]

        # 전체 협업 점수
        overall_score = sum(weighted_scores.values())

        return {
            "overall_score": overall_score,
            "raw_metrics": raw_metrics,
            "weighted_scores": weighted_scores,
            "recommendations": await self.generate_improvement_recommendations(
                raw_metrics,
                overall_score
            )
        }

    async def generate_improvement_recommendations(self, metrics, overall_score):
        """개선 권장사항을 생성합니다."""

        recommendations = []

        # 점수 구간별 권장사항
        if overall_score < 60:
            recommendations.append({
                "priority": "high",
                "area": "기본 협업 체계 구축",
                "actions": [
                    "정기적인 지식 공유 세션 도입",
                    "컨텍스트 작성 가이드라인 수립",
                    "리뷰 프로세스 간소화"
                ]
            })

        # 개별 지표 분석
        if metrics["knowledge_sharing_rate"] < self.metrics_config["knowledge_sharing_rate"]["target"]:
            recommendations.append({
                "priority": "medium",
                "area": "지식 공유 활성화",
                "actions": [
                    "컨텍스트 작성 인센티브 도입",
                    "지식 공유 챌린지 진행",
                    "템플릿 및 도구 제공"
                ]
            })

        if metrics["cross_team_collaboration"] < self.metrics_config["cross_team_collaboration"]["target"]:
            recommendations.append({
                "priority": "medium",
                "area": "팀 간 협업 강화",
                "actions": [
                    "크로스 팀 프로젝트 추진",
                    "팀 간 컨텍스트 공유 워크숍",
                    "공통 관심사 컨텍스트 식별"
                ]
            })

        return recommendations
```

## 다음 단계

팀 협업 시스템 구축 완료 후:

- [문서 사이트 구축](documentation.md) - 완성된 협업 시스템으로 문서 사이트 구축
- [API 문서화](api-docs.md) - 개발팀 특화 API 문서 협업
- [블로그 제작](blog.md) - 지식 공유를 위한 팀 블로그 운영

!!! success "협업 시스템 완성"
Context Hub 기반의 체계적인 팀 협업 환경이 구축되어 효과적인 지식 공유와 문서 관리가 가능합니다.

!!! tip "협업 활성화"
정기적인 지표 모니터링과 개선 활동을 통해 팀의 협업 문화를 지속적으로 발전시키세요.

!!! warning "권한 관리"
적절한 권한 체계를 유지하여 보안을 보장하면서도 원활한 협업이 이루어지도록 주의하세요.

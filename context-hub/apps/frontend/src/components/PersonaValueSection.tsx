import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardHeader, CardTitle, CardContent } from './ui/card';
import { Code2, FlaskConical, ServerCog, ClipboardList } from 'lucide-react';

export function PersonaValueSection() {
  return (
    <section className="landing-page-section">
      <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16 h-full flex flex-col">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">사용자별 가치</h2>
          <p className="text-gray-600 max-w-3xl mx-auto">개발자, QA, DevOps, 기획자 각각에게 제공되는 효과</p>
        </div>

        <Tabs defaultValue="dev" className="w-full">
          <TabsList className="mx-auto">
            <TabsTrigger value="dev">개발자</TabsTrigger>
            <TabsTrigger value="qa">QA/테스터</TabsTrigger>
            <TabsTrigger value="devops">DevOps</TabsTrigger>
            <TabsTrigger value="pm">기획/PM</TabsTrigger>
          </TabsList>

          <TabsContent value="dev" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Code2 className="w-5 h-5 text-emerald-600" />프롬프트 시간 90% 단축</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">간단한 질문만으로 프로젝트 맞춤 해결책을 즉시 획득합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Code2 className="w-5 h-5 text-emerald-600" />컨텍스트 스위칭 제거</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">IDE 안에서 질문하고 바로 답변을 받아 개발 흐름을 유지합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><Code2 className="w-5 h-5 text-emerald-600" />품질 3배 향상</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">현재 아키텍처를 반영한 구체적 가이드로 정확한 구현을 돕습니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="qa" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><FlaskConical className="w-5 h-5 text-emerald-600" />테스트 시나리오 자동화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">프로젝트별 테스트 전략을 AI가 제시합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><FlaskConical className="w-5 h-5 text-emerald-600" />버그 리포트 효율화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">유사 버그 사례와 해결책을 자동 매칭합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><FlaskConical className="w-5 h-5 text-emerald-600" />회귀 테스트 최적화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">변경 영향 영역을 분석해 우선순위를 제안합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="devops" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ServerCog className="w-5 h-5 text-emerald-600" />장애 대응 50% 단축</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">프로젝트 특화 트러블슈팅 가이드를 즉시 제공합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ServerCog className="w-5 h-5 text-emerald-600" />배포 스크립트 최적화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">환경별 배포 절차를 자동 커스터마이징합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ServerCog className="w-5 h-5 text-emerald-600" />모니터링 지능화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">알림 임계값/메트릭을 상황에 맞게 추천합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="pm" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-emerald-600" />요구사항 분석 가속</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">기술 제약과 리소스를 즉시 파악합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-emerald-600" />의사결정 근거 강화</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">과거 사례와 결과를 기반으로 제안합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle className="flex items-center gap-2"><ClipboardList className="w-5 h-5 text-emerald-600" />팀 커뮤니케이션 향상</CardTitle></CardHeader>
                <CardContent className="text-sm text-gray-600">기술 내용을 비개발자도 이해하도록 번역합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}



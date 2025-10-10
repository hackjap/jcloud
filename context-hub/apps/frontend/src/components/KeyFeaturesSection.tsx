import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Cpu, Cable, BookOpen, ShieldCheck } from 'lucide-react';

export function KeyFeaturesSection() {
  return (
    <section className="landing-page-section">
      <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16 h-full flex flex-col">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">핵심 기능</h2>
          <p className="text-gray-600 max-w-3xl mx-auto">AI 질의응답, MCP 연동, 통합 문서 관리</p>
        </div>

        <Tabs defaultValue="ai" className="w-full">
          <TabsList className="mx-auto">
            <TabsTrigger value="ai">AI Q&A</TabsTrigger>
            <TabsTrigger value="mcp">MCP 연동</TabsTrigger>
            <TabsTrigger value="docs">문서 관리</TabsTrigger>
            <TabsTrigger value="security">신뢰성</TabsTrigger>
          </TabsList>

          <TabsContent value="ai" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Cpu className="w-5 h-5 text-emerald-600" />지능형 문서 매칭</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">질문의 의도를 분석하여 관련 문서 3-5개를 자동 선별합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-emerald-600" />근거 문서 제시</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">각 답변에 최대 5개의 근거 문서를 표시하고 원문으로 이동합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" />실시간 검증</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">답변을 프로젝트 문서와 대조하여 정확성을 검증합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="mcp" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Cable className="w-5 h-5 text-emerald-600" />Cursor 연동</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">코드 편집 중에도 실시간 컨텍스트를 제공합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Cable className="w-5 h-5 text-emerald-600" />Claude Code</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">작업에 맞는 가이드와 문서를 자동 주입합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Cable className="w-5 h-5 text-emerald-600" />Gemini</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">프로젝트 맞춤형 질의응답을 제공합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="docs" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-emerald-600" />자동 분류</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">프로젝트·팀·기능별로 문서를 지능적으로 분류합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-emerald-600" />버전 동기화</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">Git 커밋과 문서를 자동으로 동기화합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-emerald-600" />의존성 추적</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">코드 변경 시 관련 문서 업데이트 필요성을 감지합니다.</CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="security" className="mt-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" />감사 로그</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">MCP 호출 이력을 로깅하여 신뢰성과 추적성을 확보합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" />권한 제어</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">프로젝트별 접근 제어로 데이터 보안을 강화합니다.</CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><ShieldCheck className="w-5 h-5 text-emerald-600" />정확도 보장</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-gray-600">근거 문서 누락률 5% 이하를 목표로 설계했습니다.</CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}



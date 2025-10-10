import { CheckCircle2, XCircle, Sparkles } from 'lucide-react';
import { Card } from './ui/card';

export function ValuePropsSection() {
  return (
    <section className="landing-page-section">
      <div className="container mx-auto max-w-6xl px-6 py-12 md:py-16 h-full flex flex-col">
        <div className="text-center mb-10 md:mb-14">
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">핵심 가치 제안</h2>
          <p className="text-gray-600 max-w-3xl mx-auto">
            Before/After로 보는 Context Hub의 효과
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {/* 1. AI 프롬프트 작성의 고충 */}
          <Card className="p-6 bg-red-50/60 border-red-100">
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-500 mt-1" />
              <div>
                <h3 className="font-semibold text-red-700 mb-2">AI 프롬프트 작성의 고충 (Before)</h3>
                <ul className="text-sm text-red-700/90 list-disc pl-5 space-y-1">
                  <li>프로젝트 맥락을 매번 30줄 이상 설명</li>
                  <li>긴 프롬프트 관리와 재사용의 어려움</li>
                </ul>
              </div>
            </div>
          </Card>
          <Card className="p-6 bg-emerald-50/60 border-emerald-100">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-1" />
              <div>
                <h3 className="font-semibold text-emerald-800 mb-2">한 줄 질문으로 끝 (After)</h3>
                <ul className="text-sm text-emerald-900/90 list-disc pl-5 space-y-1">
                  <li>컨텍스트 자동 주입으로 간단한 질문만</li>
                  <li>프롬프트 부담 없이 동일 품질 유지</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* 2. 컨텍스트 스위칭 */}
          <Card className="p-6 bg-red-50/60 border-red-100">
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-500 mt-1" />
              <div>
                <h3 className="font-semibold text-red-700 mb-2">컨텍스트 스위칭으로 플로우 중단 (Before)</h3>
                <ul className="text-sm text-red-700/90 list-disc pl-5 space-y-1">
                  <li>IDE ↔ 브라우저 왕복, 평균 7분 손실</li>
                  <li>검색/복사/정리로 생산성 저하</li>
                </ul>
              </div>
            </div>
          </Card>
          <Card className="p-6 bg-emerald-50/60 border-emerald-100">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-1" />
              <div>
                <h3 className="font-semibold text-emerald-800 mb-2">IDE 안에서 즉시 해결 (After)</h3>
                <ul className="text-sm text-emerald-900/90 list-disc pl-5 space-y-1">
                  <li>실시간 컨텍스트로 작업 흐름 유지</li>
                  <li>중단 없이 질문 → 답변 → 계속 코딩</li>
                </ul>
              </div>
            </div>
          </Card>

          {/* 3. 답변 품질의 한계 */}
          <Card className="p-6 bg-red-50/60 border-red-100">
            <div className="flex items-start gap-3">
              <XCircle className="w-5 h-5 text-red-500 mt-1" />
              <div>
                <h3 className="font-semibold text-red-700 mb-2">일반론적/부정확한 답변 (Before)</h3>
                <ul className="text-sm text-red-700/90 list-disc pl-5 space-y-1">
                  <li>프로젝트 특성 반영 어려움</li>
                  <li>재작업과 검증으로 시간 낭비</li>
                </ul>
              </div>
            </div>
          </Card>
          <Card className="p-6 bg-emerald-50/60 border-emerald-100">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-emerald-600 mt-1" />
              <div>
                <h3 className="font-semibold text-emerald-800 mb-2">프로젝트 맞춤형 정답 (After)</h3>
                <ul className="text-sm text-emerald-900/90 list-disc pl-5 space-y-1">
                  <li>문서/제약/아키텍처 반영한 정확한 가이드</li>
                  <li>근거 문서 최대 5개로 신뢰성 보장</li>
                </ul>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}



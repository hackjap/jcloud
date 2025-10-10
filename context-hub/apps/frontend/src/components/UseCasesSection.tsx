import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
// Import images so Vite bundles them correctly in production
import usecaseCursorImg from '@/assets/images/usecase_cursor1.png';
import usecaseClaudeImg from '@/assets/images/usecase__claudecode1.png';
import usecaseGeminiImg from '@/assets/images/usecase_gemini1.png';
import cursorLogoImg from '@/assets/images/cursor_logo.png';
import anthropicLogoImg from '@/assets/images/claude-code.png';
import geminiLogoImg from '@/assets/images/gemini_logo.jpeg';

interface UseCase {
  id: string;
  title: string;
  description: string;
  details: string;
  image: string;
  icon: React.ReactNode;
  color: string;
}

const useCases: UseCase[] = [
  {
    id: 'cursor',
    title: '빠른 정보 탐색으로 실무 효율성 향상',
    description: '개발/운영 중 필요한 내부 문서를 즉시 검색하고 활용',
    details: '트럼본 v3.0.3에서 v3.0.4 업그레이드를 위한 방법을 찾아서 간단히 요약해줄래?',
    image: usecaseCursorImg,
    icon: <img src={cursorLogoImg} alt="Cursor" className="w-6 h-6" />,
    color: 'from-blue-500 to-purple-600'
  },
  {
    id: 'claude',
    title: '코딩 에이전트와 실시간 협업',
    description: '프로젝트의 거대한 정보를 AI 에이전트에게 제공',
    details: '컨텍스트 허브의 사용자 보안 정책을 참고해서 API 개발 작업을 진행해줘.',
    image: usecaseClaudeImg,
    icon: <img src={anthropicLogoImg} alt="Claude" className="w-6 h-6" />,
    color: 'from-emerald-500 to-teal-600'
  },
  {
    id: 'gemini',
    title: '문서 분석 신뢰도 증가',
    description: '복잡한 기술 및 제품 관련 문서를 컨텍스트로 주입하여 쉽게 분석',
    details: '트럼본 애플리케이션 중 외부 OSS 미들웨어 API 통신량이 가장 많은 모듈을 찾아줘.',
    image: usecaseGeminiImg,
    icon: <img src={geminiLogoImg} alt="Gemini" className="w-6 h-6" />,
    color: 'from-orange-500 to-red-600'
  }
];

export function UseCasesSection() {
  const [activeCase, setActiveCase] = useState<string>('cursor');
  const [isZoomOpen, setIsZoomOpen] = useState(false);
  const currentCase = useCases.find(useCase => useCase.id === activeCase) || useCases[0];

  return (
    <section className="landing-page-section bg-gradient-to-br from-gray-50 to-white relative">
      <div className="container mx-auto max-w-7xl px-8 py-16 md:py-20">
        {/* 섹션 제목 */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-gray-900 mb-6">
            어떻게 사용하나요? 실무에서 바로 활용하세요.
          </h2>
          <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto">
            다양한 AI 도구에서 컨텍스트 허브로 개발 속도를 가속화 해보세요.
          </p>
        </div>

        {/* 탭 네비게이션 */}
        <div className="flex flex-wrap justify-center gap-4 mb-12">
          {useCases.map((useCase) => (
            <button
              key={useCase.id}
              onClick={() => setActiveCase(useCase.id)}
              className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-medium transition-all duration-300 ${activeCase === useCase.id
                  ? 'bg-white text-gray-900 shadow-lg border border-gray-200'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-white/50'
                }`}
            >
              {useCase.icon}
              <span className="text-lg">{useCase.title}</span>
            </button>
          ))}
        </div>

        {/* 콘텐츠 영역 - 레퍼런스 UI 스타일 적용 */}
        <div className="grid lg:grid-cols-5 gap-16 items-center">
          {/* 좌측: 설명 (3/5 비율) */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 text-gray-900 text-sm font-medium mb-6">
                {currentCase.icon}
                <span>
                  {currentCase.id === 'cursor'
                    ? 'CURSOR'
                    : currentCase.id === 'claude'
                    ? 'CLAUDE CODE'
                    : 'GEMINI CLI'}
                </span>
              </div>
              <h3 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6 leading-tight">
                {currentCase.title}
              </h3>
              <p className="text-xl text-gray-600 leading-relaxed mb-8">
                {currentCase.description}
              </p>
            </div>

            {/* 특징 리스트 */}
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 bg-gradient-to-r ${currentCase.color} rounded-full mt-3 flex-shrink-0`}></div>
                <div>
                  <h4 className="font-semibold text-gray-900 text-lg">실시간 컨텍스트 제공</h4>
                  <p className="text-gray-600">작업에 필요한 문서나 정보를 즉시 AI에게 전달</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 bg-gradient-to-r ${currentCase.color} rounded-full mt-3 flex-shrink-0`}></div>
                <div>
                  <h4 className="font-semibold text-gray-900 text-lg">자동 검색 최적화</h4>
                  <p className="text-gray-600">AI가 질문 의도를 파악하여 관련 문서 자동 검색</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 bg-gradient-to-r ${currentCase.color} rounded-full mt-3 flex-shrink-0`}></div>
                <div>
                  <h4 className="font-semibold text-gray-900 text-lg">개발 생산성 향상</h4>
                  <p className="text-gray-600">정보 탐색 시간을 대폭 단축하여 핵심 업무에 집중</p>
                </div>
              </div>
            </div>

            {/* 사용 예시 */}
            <div className="bg-gray-900 rounded-2xl p-6 text-white border border-gray-800">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-gray-400 text-sm ml-2">User Prompt</span>
              </div>
              <div className="font-mono text-sm">
                <div className="text-gray-300 leading-relaxed">
                  <span className="text-green-400">$</span> {currentCase.details}
                </div>
              </div>
            </div>

            {/* 현재 지원 플랫폼 */}
            <div className="text-gray-500 text-sm">
              현재 {currentCase.id === 'cursor' ? 'Cursor' : currentCase.id === 'claude' ? 'Claude Code' : 'Gemini CLI'}에서 지원 가능
            </div>
          </div>

          {/* 우측: 시각적 인터페이스 (2/5 비율) */}
          <div className="lg:col-span-3 relative">
            {/* 배경 그라데이션 */}
            <div className={`absolute inset-0 bg-gradient-to-br ${currentCase.color} opacity-5 rounded-3xl blur-3xl transform scale-110`}></div>

            {/* 메인 컨테이너 */}
            <div className="relative bg-gray-900 rounded-3xl p-1 shadow-2xl border border-gray-800">
              {/* 창 상단바 */}
              <div className="flex items-center gap-2 p-4 border-b border-gray-800">
                <div className="flex gap-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <div className="flex-1 text-center">
                  <div className="text-white text-sm font-medium">
                    {currentCase.id === 'cursor' ? 'Cursor' : currentCase.id === 'claude' ? 'Claude Code' : 'Gemini CLI'}
                  </div>
                </div>
              </div>

              {/* 이미지 영역 */}
              <div className="relative rounded-b-3xl overflow-hidden" style={{ height: '500px' }}>
                <div className="relative group cursor-pointer h-full overflow-hidden bg-gray-900" onClick={() => setIsZoomOpen(true)}>
                  <img
                    src={currentCase.image}
                    alt={`${currentCase.title} 사용 예시`}
                    className={`w-full h-full block transition-transform duration-300 origin-top-left object-cover object-left-top ${['claude', 'gemini'].includes(currentCase.id) ? 'scale-110' : ''} group-hover:scale-125`}
                  />

                  {/* 확대 아이콘 오버레이 */}
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-20 transition-all duration-300 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-white rounded-full p-3 shadow-lg">
                      <Maximize2 className="w-6 h-6 text-gray-700" />
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* 플로팅 카드들 */}
            <div className="absolute -right-6 top-20 bg-white rounded-lg shadow-xl p-3 border border-gray-200 transform rotate-2 hover:rotate-0 transition-all duration-300 z-10 max-w-[120px]">
              <div className="text-xs font-semibold text-gray-900 mb-1">정보 탐색</div>
              <div className="text-xs text-gray-600 mb-2">Context 추출</div>
              <div className={`w-6 h-0.5 bg-gradient-to-r ${currentCase.color} rounded-full`}></div>
            </div>

            <div className="absolute -left-6 bottom-20 bg-white rounded-lg shadow-xl p-3 border border-gray-200 transform -rotate-2 hover:rotate-0 transition-all duration-300 z-10 max-w-[120px]">
              <div className="text-xs font-semibold text-gray-900 mb-1">답변 생성</div>
              <div className="text-xs text-gray-600 mb-2">Context 유지</div>
              <div className={`w-6 h-0.5 bg-gradient-to-r ${currentCase.color} rounded-full`}></div>
            </div>
          </div>
        </div>


        {/* Before/After 비교 */}
        <div className="mt-20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12">
            {/* AS-IS 컬럼 */}
            <div>
              <div className="text-center mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-red-700 mb-2">
                  AS-IS
                </h3>
                <p className="text-lg text-red-600">
                  컨텍스트 관리 없이 AI 협업한다면.
                </p>
              </div>
              <div className="space-y-6">
                {/* AI 프롬프트 작성 */}
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">×</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-700 mb-3">AI 프롬프트 작성의 고충</h4>
                      <ul className="text-sm text-red-700/90 space-y-2">
                        <li>• 프로젝트 맥락을 매번 30줄 이상 설명</li>
                        <li>• 긴 프롬프트 관리와 재사용의 어려움</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 컨텍스트 스위칭 */}
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">×</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-700 mb-3">컨텍스트 스위칭으로 플로우 중단</h4>
                      <ul className="text-sm text-red-700/90 space-y-2">
                        <li>• IDE ↔ 브라우저 왕복 시간 발생</li>
                        <li>• 검색/복사/정리로 생산성 저하</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 답변 품질 */}
                <div className="bg-red-50 border border-red-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">×</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-red-700 mb-3">일반론적/부정확한 답변</h4>
                      <ul className="text-sm text-red-700/90 space-y-2">
                        <li>• 프로젝트 특성 반영 어려움</li>
                        <li>• 재작업과 검증으로 시간 낭비</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* TO-BE 컬럼 */}
            <div>
              <div className="text-center mb-8">
                <h3 className="text-2xl md:text-3xl font-bold text-emerald-700 mb-2">
                  TO-BE
                </h3>
                <p className="text-lg text-emerald-600">
                  Context Hub 도입한다면.
                </p>
              </div>
              <div className="space-y-6">
                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-800 mb-3">간단한 프롬프트로 끝</h4>
                      <ul className="text-sm text-emerald-900/90 space-y-2">
                        <li>• 컨텍스트 자동 주입으로 간단한 질문만</li>
                        <li>• 긴 프롬프트 작성 부담 없이 동일 품질 유지</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-800 mb-3">동일한 워크스페이스 내에서 즉시 해결</h4>
                      <ul className="text-sm text-emerald-900/90 space-y-2">
                        <li>• 실시간 컨텍스트로 작업 흐름 유지</li>
                        <li>• 중단 없이 질문 → 답변 → 계속 코딩</li>
                      </ul>
                    </div>
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-6">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="text-white text-sm font-bold">✓</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-emerald-800 mb-3">프로젝트 맞춤형 가이드 제공</h4>
                      <ul className="text-sm text-emerald-900/90 space-y-2">
                        <li>• 규칙/요구사항/아키텍처 등 프로젝트별 최신 정보가 반영된 AI 답변 제공</li>
                        <li>• 필요한 정보 탐색 후 참조하여 신뢰성 보장</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* 이미지 확대 모달 */}
        {isZoomOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4"
            onClick={() => setIsZoomOpen(false)}
          >
            <div className="relative max-w-7xl max-h-full">
              {/* 닫기 버튼 */}
              <button
                onClick={() => setIsZoomOpen(false)}
                className="absolute top-4 right-4 z-10 bg-white rounded-full p-2 shadow-lg hover:bg-gray-100 transition-colors duration-200"
              >
                <X className="w-6 h-6 text-gray-700" />
              </button>

              {/* 확대된 이미지 */}
              <img
                src={currentCase.image}
                alt={`${currentCase.title} 사용 예시 - 확대`}
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              />

              {/* 이미지 정보 */}
              <div className="absolute bottom-4 left-4 bg-white rounded-lg p-3 shadow-lg max-w-md">
                <h4 className="font-semibold text-gray-900 mb-1">{currentCase.title}</h4>
                <p className="text-sm text-gray-600">{currentCase.description}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}



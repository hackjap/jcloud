import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Search, 
  Plus, 
  Edit, 
  Trash2, 
  Eye, 
  Check, 
  X, 
  Info,
  AlertCircle,
  Settings
} from 'lucide-react';

/**
 * 색상 가독성 테스트용 샘플 페이지
 * 수정된 CSS 변수 시스템이 올바르게 작동하는지 검증
 */
const ColorTestPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-background text-foreground p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* 페이지 헤더 */}
        <header className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-gray-900">
            Context Hub 색상 시스템 테스트 페이지
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            수정된 HSL 색상 시스템이 올바르게 작동하고 가독성 문제가 해결되었는지 검증합니다.
          </p>
        </header>

        {/* 1. 기본 버튼 테스트 - 가장 중요한 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Primary 버튼 테스트 (핵심 검증)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-4">
              <Button variant="default">
                <Plus className="w-4 h-4 mr-2" />
                Primary Button
              </Button>
              <Button variant="secondary">
                <Edit className="w-4 h-4 mr-2" />
                Secondary Button
              </Button>
              <Button variant="destructive">
                <Trash2 className="w-4 h-4 mr-2" />
                Delete Button
              </Button>
              <Button variant="outline">
                <Eye className="w-4 h-4 mr-2" />
                Outline Button
              </Button>
              <Button variant="ghost">
                Ghost Button
              </Button>
            </div>
            
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700 mb-2">
                <strong>검증 포인트:</strong> Primary 버튼이 Context Hub 에메랄드 색상(#059669)으로 표시되고, 
                흰색 텍스트가 명확하게 보여야 합니다.
              </p>
              <p className="text-xs text-gray-500">
                이전 문제: bg-primary → hsl(#059669) → 투명/흰색 폴백 → 흰색 배경에 흰색 텍스트
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 2. Context Hub 전용 색상 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Context Hub 브랜드 색상 팔레트 테스트
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
              <div className="bg-context-primary-50 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-50 rounded mb-2"></div>
                <span className="text-sm font-medium text-gray-800">50</span>
              </div>
              <div className="bg-context-primary-100 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-100 rounded mb-2"></div>
                <span className="text-sm font-medium text-gray-800">100</span>
              </div>
              <div className="bg-context-primary-500 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-500 rounded mb-2"></div>
                <span className="text-sm font-medium text-white">500</span>
              </div>
              <div className="bg-context-primary-600 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-600 rounded mb-2"></div>
                <span className="text-sm font-medium text-white">600</span>
              </div>
              <div className="bg-context-primary-700 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-700 rounded mb-2"></div>
                <span className="text-sm font-medium text-white">700</span>
              </div>
              <div className="bg-context-primary-800 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-800 rounded mb-2"></div>
                <span className="text-sm font-medium text-white">800</span>
              </div>
              <div className="bg-context-primary-900 p-4 rounded-lg text-center">
                <div className="w-full h-16 bg-context-primary-900 rounded mb-2"></div>
                <span className="text-sm font-medium text-white">900</span>
              </div>
            </div>
            
            <div className="p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-700">
                <strong>검증 포인트:</strong> 모든 색상 단계가 올바르게 표시되고, 
                각 색상에 적절한 대비를 가진 텍스트가 명확히 보여야 합니다.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 3. 실제 UI 컴포넌트 조합 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              실제 UI 컴포넌트 조합 테스트
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            
            {/* 검색바 + 버튼 조합 */}
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-gray-800">검색 인터페이스</h3>
              <div className="flex gap-3 max-w-md">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input 
                    placeholder="컨텍스트 검색..."
                    className="pl-10 border-gray-300 focus:border-primary focus:ring-primary"
                  />
                </div>
                <Button>
                  <Search className="w-4 h-4 mr-2" />
                  검색
                </Button>
              </div>
            </div>

            {/* 상태 배지 테스트 */}
            <div className="space-y-2">
              <h3 className="text-lg font-medium text-gray-800">상태 배지</h3>
              <div className="flex flex-wrap gap-2">
                <Badge variant="default" className="bg-primary text-primary-foreground">
                  활성 상태
                </Badge>
                <Badge variant="secondary">
                  보조 배지
                </Badge>
                <Badge variant="destructive">
                  오류 상태
                </Badge>
                <Badge variant="outline">
                  outline 배지
                </Badge>
              </div>
            </div>

            {/* 알림 메시지 테스트 */}
            <div className="space-y-3">
              <h3 className="text-lg font-medium text-gray-800">알림 메시지</h3>
              <Alert className="border-primary/20 bg-primary/5">
                <Info className="w-4 h-4" />
                <AlertDescription className="text-gray-700">
                  <strong>성공:</strong> Context Hub 색상 시스템이 올바르게 작동하고 있습니다.
                </AlertDescription>
              </Alert>
              
              <Alert className="border-destructive/20 bg-destructive/5">
                <AlertCircle className="w-4 h-4" />
                <AlertDescription className="text-gray-700">
                  <strong>주의:</strong> 이전에는 이런 메시지에서 텍스트 가독성 문제가 발생했었습니다.
                </AlertDescription>
              </Alert>
            </div>
          </CardContent>
        </Card>

        {/* 4. Context Hub 스타일 카드 테스트 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900">
              Context Hub 고유 스타일 테스트
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              {/* Context Card 스타일 */}
              <div className="bg-gradient-to-br from-white to-gray-50/50 border border-gray-200/60 rounded-2xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:scale-[1.01] transition-all duration-400 backdrop-blur-sm">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary to-context-primary-700 flex items-center justify-center shadow-md">
                    <Check className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900 mb-1">컨텍스트 카드</h3>
                    <p className="text-sm text-gray-600 mb-3">
                      Context Hub 고유 디자인이 적용된 카드입니다.
                    </p>
                    <Button size="sm" className="bg-primary hover:bg-context-primary-700">
                      <Eye className="w-3 h-3 mr-1" />
                      보기
                    </Button>
                  </div>
                </div>
              </div>

              {/* 시그니처 버튼 스타일 */}
              <div className="bg-white border border-gray-200 rounded-2xl p-6 space-y-4">
                <h3 className="font-semibold text-gray-900">시그니처 버튼</h3>
                <button className="group relative overflow-hidden bg-gradient-to-r from-context-primary-600 via-context-primary-600 to-context-primary-700 hover:from-context-primary-700 hover:via-context-primary-700 hover:to-context-primary-800 text-white font-semibold px-6 py-3 rounded-xl shadow-[0_4px_20px_rgba(5,150,105,0.3)] hover:shadow-[0_8px_30px_rgba(5,150,105,0.4)] transform hover:scale-[1.02] transition-all duration-300 border border-context-primary-500/20 before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white/20 before:to-transparent before:translate-x-[-100%] hover:before:translate-x-[100%] before:transition-transform before:duration-700">
                  <span className="relative z-10 flex items-center gap-2">
                    <Plus className="w-4 h-4 group-hover:rotate-12 transition-transform duration-300" />
                    Context Hub 버튼
                  </span>
                </button>
              </div>

              {/* 검색 바 스타일 */}
              <div className="bg-white border border-gray-200 rounded-2xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">시그니처 검색</h3>
                <div className="group relative bg-gradient-to-r from-white via-white to-gray-50/50 rounded-2xl p-2 shadow-[0_10px_40px_rgba(0,0,0,0.06)] hover:shadow-[0_20px_60px_rgba(0,0,0,0.1)] border border-gray-200/60 backdrop-blur-sm transition-all duration-500">
                  <div className="flex items-center gap-3 px-4">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-context-primary-600 to-context-primary-700 flex items-center justify-center shadow-md group-hover:scale-110 transition-all duration-300">
                      <Search className="w-4 h-4 text-white" />
                    </div>
                    <input 
                      placeholder="고급 검색 인터페이스..."
                      className="flex-1 py-2 bg-transparent placeholder-gray-400 text-gray-800 outline-none focus:placeholder-gray-300 transition-all duration-300"
                    />
                    <Button size="sm" className="bg-gradient-to-r from-context-primary-600 to-context-primary-700 hover:from-context-primary-700 hover:to-context-primary-800">
                      검색
                    </Button>
                  </div>
                </div>
              </div>

            </div>
          </CardContent>
        </Card>

        {/* 5. 가독성 검증 체크리스트 */}
        <Card className="border-context-primary-200 bg-gradient-to-r from-context-primary-50/50 to-white">
          <CardHeader>
            <CardTitle className="text-xl font-semibold text-gray-900 flex items-center gap-2">
              <Check className="w-6 h-6 text-context-primary-600" />
              가독성 검증 체크리스트
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium text-gray-800">✅ 해결된 문제들</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    Primary 버튼이 올바른 에메랄드 색상으로 표시
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    흰색 배경에 흰색 텍스트 문제 해결
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    CSS 변수 HSL 형식 통일 완료
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green-600" />
                    oklch() 표기법 완전 제거
                  </li>
                </ul>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium text-gray-800">🎯 검증해야 할 항목들</h4>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    모든 텍스트가 배경과 명확한 대비를 가지는지
                  </li>
                  <li className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    Context Hub 브랜드 색상이 일관되게 적용되는지
                  </li>
                  <li className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    호버 상태에서도 가독성이 유지되는지
                  </li>
                  <li className="flex items-center gap-2">
                    <Eye className="w-4 h-4 text-blue-600" />
                    새로운 UI 작업 시 색상 충돌이 없는지
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 푸터 */}
        <footer className="text-center py-8">
          <p className="text-gray-500">
            Context Hub 색상 시스템 테스트 페이지 | 2025년 1월
          </p>
        </footer>

      </div>
    </div>
  );
};

export default ColorTestPage;
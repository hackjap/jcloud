import { CreateProjectModal } from './CreateProjectModal';

export function ProjectModalTest() {
  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">프로젝트 생성 모달 테스트</h1>
        
        <div className="space-y-8">
          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">기본 사용법</h2>
            <p className="text-gray-600 mb-4">
              아래 버튼을 클릭하여 프로젝트 생성 모달을 테스트할 수 있습니다.
            </p>
            <CreateProjectModal />
          </div>

          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">커스텀 트리거</h2>
            <p className="text-gray-600 mb-4">
              커스텀 버튼으로 모달을 열 수 있습니다.
            </p>
            <CreateProjectModal 
              trigger={
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors">
                  커스텀 프로젝트 생성
                </button>
              }
            />
          </div>

          <div className="bg-white rounded-lg border p-6">
            <h2 className="text-xl font-semibold mb-4">성공 콜백</h2>
            <p className="text-gray-600 mb-4">
              프로젝트 생성 성공 시 콜백이 실행됩니다.
            </p>
            <CreateProjectModal 
              onSuccess={() => {
                console.log('프로젝트 생성 성공!');
                alert('프로젝트가 성공적으로 생성되었습니다!');
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
} 
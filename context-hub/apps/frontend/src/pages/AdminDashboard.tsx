import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { 
  Users, 
  FileText, 
  Activity, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle,
  Clock,
  Download
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  // 샘플 데이터 (실제로는 API에서 가져올 예정)
  const stats = {
    totalUsers: 156,
    totalDocuments: 1247,
    activeSessions: 23,
    storageUsed: 67, // 퍼센트
    documentsThisMonth: 89,
    documentsLastMonth: 76
  };

  const recentActivity = [
    { id: 1, action: '문서 업로드', user: '김개발', document: 'API 가이드 v2.1', time: '5분 전' },
    { id: 2, action: '문서 수정', user: '이디자인', document: 'UI 컴포넌트 가이드', time: '12분 전' },
    { id: 3, action: '문서 삭제', user: '박기획', document: '구버전 문서', time: '1시간 전' },
    { id: 4, action: '사용자 등록', user: '최신입', document: '-', time: '2시간 전' },
  ];

  const chartData = [
    { name: '1월', documents: 65, users: 12 },
    { name: '2월', documents: 78, users: 18 },
    { name: '3월', documents: 89, users: 25 },
    { name: '4월', documents: 92, users: 32 },
    { name: '5월', documents: 85, users: 28 },
    { name: '6월', documents: 89, users: 35 },
  ];

  const systemHealth = {
    status: 'healthy',
    uptime: '99.9%',
    lastBackup: '2024-01-15 02:00',
    nextBackup: '2024-01-16 02:00'
  };

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">관리자 대시보드</h1>
        <p className="text-gray-600 mt-2">
          Context Hub 시스템 현황 및 통계
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 사용자</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
              +12% from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 문서</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalDocuments}</div>
            <p className="text-xs text-muted-foreground">
              +{stats.documentsThisMonth - stats.documentsLastMonth} from last month
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">활성 세션</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeSessions}</div>
            <p className="text-xs text-muted-foreground">
              현재 접속 중
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">스토리지 사용량</CardTitle>
            <Download className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.storageUsed}%</div>
            <Progress value={stats.storageUsed} className="mt-2" />
            <p className="text-xs text-muted-foreground mt-1">
              2.1GB / 3.2GB 사용 중
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Chart */}
        <Card>
          <CardHeader>
            <CardTitle>문서 및 사용자 증가 추이</CardTitle>
            <CardDescription>
              최근 6개월간의 문서 업로드 및 사용자 증가 현황
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="documents" fill="#3b82f6" name="문서" />
                <Bar dataKey="users" fill="#10b981" name="사용자" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* System Health */}
        <Card>
          <CardHeader>
            <CardTitle>시스템 상태</CardTitle>
            <CardDescription>
              서버 및 데이터베이스 상태 모니터링
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {systemHealth.status === 'healthy' ? (
                  <CheckCircle className="w-5 h-5 text-green-500" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                )}
                <span className="font-medium">서버 상태</span>
              </div>
              <Badge variant={systemHealth.status === 'healthy' ? 'default' : 'destructive'}>
                {systemHealth.status === 'healthy' ? '정상' : '오류'}
              </Badge>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">가동률</span>
              <span className="font-medium">{systemHealth.uptime}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">마지막 백업</span>
              <span className="font-medium">{systemHealth.lastBackup}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">다음 백업</span>
              <span className="font-medium">{systemHealth.nextBackup}</span>
            </div>

            <Button className="w-full mt-4">
              시스템 상태 상세보기
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>최근 활동</CardTitle>
          <CardDescription>
            시스템에서 발생한 최근 활동 내역
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivity.map((activity) => (
              <div key={activity.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <div>
                    <p className="font-medium">{activity.action}</p>
                    <p className="text-sm text-gray-600">
                      {activity.user} • {activity.document}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Clock className="w-4 h-4" />
                  {activity.time}
                </div>
              </div>
            ))}
          </div>
          
          <div className="mt-6 text-center">
            <Button variant="outline">
              모든 활동 내역 보기
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>빠른 작업</CardTitle>
          <CardDescription>
            자주 사용하는 관리 기능들
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Users className="w-6 h-6" />
              사용자 관리
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <FileText className="w-6 h-6" />
              문서 관리
            </Button>
            <Button variant="outline" className="h-20 flex flex-col gap-2">
              <Activity className="w-6 h-6" />
              시스템 설정
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}; 
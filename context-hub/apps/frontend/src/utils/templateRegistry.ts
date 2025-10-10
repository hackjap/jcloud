import { cleanMarkdown, extractHeadings } from './markdownExtract';
import {
  basicSanitize,
  transactionSpecPreprocess,
} from './templatePreprocessors';

export type TemplateResult = {
  markdown: string;
  metadata: Record<string, any>;
  issues: string[];
};

export type TemplateApply = (rawMarkdown: string) => TemplateResult;

export type TemplateDefinition = {
  id: string;
  name: string;
  description: string;
  required?: string[];
  apply: TemplateApply;
  tags?: string[];
};

function clampTable(markdown: string, maxRows = 20): string {
  const blocks = markdown.split('\n');
  const out: string[] = [];
  let inTable = false;
  let rowCount = 0;
  for (const line of blocks) {
    if (line.trim().startsWith('|')) {
      inTable = true;
      rowCount += 1;
      if (rowCount <= maxRows) out.push(line);
      continue;
    }
    if (inTable) {
      inTable = false;
      rowCount = 0;
      out.push('');
    }
    out.push(line);
  }
  return out.join('\n');
}

function composeDoc(
  title: string,
  sections: Array<{ title: string; body: string }>
) {
  const parts: string[] = [`# ${title}`, ''];
  for (const s of sections) {
    if (!s.body?.trim()) continue;
    parts.push(`## ${s.title}`);
    parts.push(s.body.trim());
    parts.push('');
  }
  return parts.join('\n');
}

const serviceDescription: TemplateDefinition = {
  id: 'service-description',
  name: 'Service Description',
  description: '서비스 개요/소유자/버전/의존성을 정리하는 템플릿',
  required: ['Overview'],
  tags: ['service', 'description'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end =
        idx + 1 < headings.length
          ? headings[idx + 1].index
          : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const kv = (key: string) => {
      const pattern = new RegExp('^' + key + '\\s*[:：]\\s*(.+)$', 'im');
      const m = pattern.exec(cleaned);
      return m ? m[1].trim() : '';
    };

    const overview = section(/개요|overview|요약|summary/i);
    const owner = kv('Owner') || kv('담당자') || kv('책임자');
    const version = kv('Version') || 'v1';
    const deps = section(/Dependencies|의존성/i);

    const md = composeDoc('Service Description', [
      { title: 'Overview', body: overview },
      { title: 'Owner', body: owner },
      { title: 'Version', body: version },
      { title: 'Dependencies', body: deps },
    ]);

    const finalMd = clampTable(md, 50);
    const issues: string[] = [];
    if (!overview) issues.push('Missing Overview');

    return {
      markdown: finalMd,
      metadata: {
        templateId: 'service-description',
        owner,
        version,
        hasDependencies: !!deps,
      },
      issues,
    };
  },
};

const apiChangelog: TemplateDefinition = {
  id: 'api-changelog',
  name: 'API Changelog',
  description: '서비스, 버전, 변경사항 표를 포함하는 템플릿',
  required: ['Service', 'Version', 'Changes'],
  tags: ['api', 'changelog'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const service = (
      /^Service\s*[:：]\s*(.+)$/im.exec(cleaned)?.[1] || ''
    ).trim();
    const version = (
      /^Version\s*[:：]\s*(.+)$/im.exec(cleaned)?.[1] || ''
    ).trim();

    // 첫 번째 표 블록만 유지
    const tableMatch = cleaned.match(/(^|\n)\|[\s\S]*?(?:\n\n|$)/);
    const changesTable = tableMatch ? tableMatch[0].trim() : '';

    const md = composeDoc('API Changelog', [
      { title: 'Service', body: service },
      { title: 'Version', body: version || 'v1' },
      { title: 'Changes', body: changesTable },
    ]);

    const issues: string[] = [];
    if (!changesTable) issues.push('Missing Changes table');

    return {
      markdown: md,
      metadata: { templateId: 'api-changelog', service, version },
      issues,
    };
  },
};

const testReport: TemplateDefinition = {
  id: 'test-report',
  name: 'Test Report',
  description: '요약/성공률/실패 사례 표 기반 테스트 리포트',
  required: ['Summary', 'Pass Rate'],
  tags: ['qa', 'report'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const summarySection = (
      /^(?:요약|Summary)\s*\n+([\s\S]*?)(?:\n\n|$)/im.exec(cleaned)?.[1] || ''
    ).trim();
    const passRate = (
      /^(?:Pass\s*Rate|성공률)\s*[:：]\s*(.+)$/im.exec(cleaned)?.[1] || ''
    ).trim();
    const failedTable =
      cleaned
        .match(/(^|\n)\|[^\n]*Failed[^\n]*\|[\s\S]*?(?:\n\n|$)/i)?.[0]
        ?.trim() || '';

    const md = composeDoc('Test Report', [
      { title: 'Summary', body: summarySection },
      { title: 'Pass Rate', body: passRate || 'N/A' },
      { title: 'Failures', body: failedTable },
    ]);

    const issues: string[] = [];
    if (!summarySection) issues.push('Missing Summary');

    return {
      markdown: md,
      metadata: { templateId: 'test-report', passRate },
      issues,
    };
  },
};

// 단위테스트 문서 템플릿
const unitTestDocument: TemplateDefinition = {
  id: 'unit-test-document',
  name: '단위테스트 문서',
  description: '단위테스트 계획, 케이스, 결과를 정리하는 문서 템플릿',
  required: ['Test Cases', 'Test Results'],
  tags: ['unit-test', 'testing', 'qa'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end =
        idx + 1 < headings.length
          ? headings[idx + 1].index
          : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const kv = (key: string) => {
      const pattern = new RegExp('^\\s*' + key + '\\s*[:：]\\s*(.+)$', 'im');
      const m = pattern.exec(cleaned);
      return m ? m[1].trim() : '';
    };

    const firstTableFrom = (text: string) => {
      if (!text) return '';
      const m = text.match(/(^|\n)\|[\s\S]*?(?:\n\n|$)/);
      return m ? m[0].trim() : '';
    };

    // 기본 정보 추출
    const testTarget = kv('테스트\s*대상|Target|Subject') || kv('모듈명|Module|Class');
    const testDate = kv('테스트\s*일자|Test\s*Date|Date');
    const tester = kv('테스터|Tester|Author|작성자');
    const version = kv('버전|Version') || 'v1.0';

    // 섹션 추출
    const overview = section(/개요|Overview|목적|Purpose/i);
    const testPlan = section(/테스트\s*계획|Test\s*Plan|계획/i);
    const testCasesRaw = section(/테스트\s*케이스|Test\s*Cases|테스트\s*시나리오/i);
    const testResultsRaw = section(/테스트\s*결과|Test\s*Results|결과/i);
    const coverage = section(/커버리지|Coverage/i);
    const issues = section(/이슈|Issues|문제점|Bugs/i);

    // 테스트 케이스 표 추출 (없으면 기본 구조 제공)
    const testCasesTable = firstTableFrom(testCasesRaw) || [
      '| 테스트 케이스 ID | 테스트 시나리오 | 입력값 | 예상 결과 | 우선순위 |',
      '|------------------|------------------|--------|-----------|----------|',
      '| TC_001 | 정상 입력값 테스트 | valid_input | success | High |',
      '| TC_002 | 경계값 테스트 | boundary_value | success | Medium |',
      '| TC_003 | 예외 상황 테스트 | invalid_input | error_handled | High |',
    ].join('\n');

    // 테스트 결과 표 추출 (없으면 기본 구조 제공)
    const testResultsTable = firstTableFrom(testResultsRaw) || [
      '| 테스트 케이스 ID | 실행 결과 | 실제 결과 | 상태 | 비고 |',
      '|------------------|-----------|-----------|------|------|',
      '| TC_001 | Pass | success | ✅ | 정상 동작 |',
      '| TC_002 | Pass | success | ✅ | 경계값 처리 정상 |',
      '| TC_003 | Fail | unexpected_error | ❌ | 예외 처리 개선 필요 |',
    ].join('\n');

    // 커버리지 정보 추출
    const coverageInfo = coverage || [
      '- **라인 커버리지**: 85%',
      '- **브랜치 커버리지**: 78%',
      '- **함수 커버리지**: 92%',
    ].join('\n');

    // 통계 정보 계산
    const passCount = (testResultsTable.match(/Pass|\✅/g) || []).length;
    const failCount = (testResultsTable.match(/Fail|\❌/g) || []).length;
    const totalTests = passCount + failCount;
    const successRate = totalTests > 0 ? Math.round((passCount / totalTests) * 100) : 0;

    const md = composeDoc('단위테스트 문서', [
      {
        title: '1. 테스트 개요',
        body: [
          `- **테스트 대상**: ${testTarget}`,
          `- **테스트 일자**: ${testDate}`,
          `- **테스터**: ${tester}`,
          `- **버전**: ${version}`,
          `- **전체 테스트**: ${totalTests}개`,
          `- **성공률**: ${successRate}%`,
          '',
          overview || '이 문서는 단위테스트의 계획, 실행, 결과를 기록합니다.',
        ].join('\n'),
      },
      { 
        title: '2. 테스트 계획', 
        body: testPlan || [
          '### 테스트 목표',
          '- 기능 정확성 검증',
          '- 경계값 및 예외 상황 처리 확인',
          '- 코드 커버리지 목표: 80% 이상',
          '',
          '### 테스트 환경',
          '- 개발환경: Local Development',
          '- 테스트 프레임워크: Jest/JUnit',
          '- Mock 데이터: 테스트용 샘플 데이터',
        ].join('\n')
      },
      { title: '3. 테스트 케이스', body: testCasesTable },
      { title: '4. 테스트 결과', body: testResultsTable },
      { title: '5. 코드 커버리지', body: coverageInfo },
      { 
        title: '6. 발견된 이슈', 
        body: issues || [
          '### 주요 이슈',
          '- 이슈 없음',
          '',
          '### 개선 사항',
          '- 추가 테스트 케이스 검토 필요',
          '- 커버리지 향상 방안 모색',
        ].join('\n')
      },
    ]);

    const finalMd = clampTable(md, 50);
    const validationIssues: string[] = [];
    
    if (!testTarget) validationIssues.push('테스트 대상 누락');
    if (!testCasesRaw && !firstTableFrom(testCasesRaw)) validationIssues.push('테스트 케이스 누락');
    if (successRate < 70) validationIssues.push('테스트 성공률이 70% 미만');

    return {
      markdown: finalMd,
      metadata: {
        templateId: 'unit-test-document',
        testTarget,
        version,
        totalTests,
        successRate,
        passCount,
        failCount,
      },
      issues: validationIssues,
    };
  },
};

// 임시 템플릿: 거래 처리 기술서 → 표준 형식 변환
const transactionSpec: TemplateDefinition = {
  id: 'transaction-spec',
  name: '거래 처리 기술서 (임시)',
  description: '거래 기술서 원문을 표준 섹션으로 재구성하는 임시 템플릿',
  tags: ['transaction', 'spec', 'korean'],
  apply: raw => {
    const pre = transactionSpecPreprocess(raw);
    const cleaned = cleanMarkdown(pre);
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end =
        idx + 1 < headings.length
          ? headings[idx + 1].index
          : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const kv = (key: string, src?: string) => {
      const base = src ?? cleaned;
      const pattern = new RegExp('^\\s*' + key + '\\s*[:：]\\s*(.+)$', 'im');
      const m = pattern.exec(base);
      return m ? m[1].trim() : '';
    };

    const firstTableFrom = (text: string) => {
      if (!text) return '';
      const m = text.match(/(^|\n)\|[\s\S]*?(?:\n\n|$)/);
      return m ? m[0].trim() : '';
    };

    // 기본 메타 정보
    const title = (
      /^\s*(?:거래명|프로세스명|Title)\s*[:：]\s*(.+)$/im.exec(cleaned)?.[1] ||
      ''
    ).trim();
    const tradeId = kv('거래\s*ID|거래코드|거래 코드');
    const tradeName = kv('거래명|프로세스명|명칭') || title;
    const createdAt = kv('작성일|Date');
    const author = kv('작성자|Author');
    const version = kv('버전|Version') || 'v1';

    // 섹션 추출
    const purpose = section(/목적|Purpose/i);
    const flowRaw = section(/처리\s*흐름|Flow|Process/i);
    const inputRaw = section(/입력\s*데이터|Input/i);
    const outputRaw = section(/출력\s*데이터|Output/i);
    const ifaceRaw = section(
      /연계\s*시스템|외부\s*인터페이스|Interface|System/i
    );
    const errorRaw = section(/예외|오류\s*코드|Error/i);
    const noteRaw = section(/비고|Notes?/i);

    // 처리 흐름 → 번호 리스트만 취합
    const flowSteps: string[] = [];
    if (flowRaw) {
      for (const line of flowRaw.split('\n')) {
        const m = /^\s*(?:\d+|[\-\*])(?:[\.)]\s*|\s+)(.+)$/.exec(line.trim());
        if (m && m[1]) flowSteps.push(m[1].trim());
      }
    }

    const flowMd = flowSteps.length
      ? flowSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')
      : '1. (처리 단계1)\n2. (처리 단계2)\n3. (처리 단계3)';

    // 표 추출 (없으면 헤더만)
    const inputTable =
      firstTableFrom(inputRaw) ||
      [
        '| 필드명 | 타입 | 길이 | 필수 여부 | 설명 |',
        '|--------|------|------|-----------|------|',
        '|  |  |  |  |  |',
      ].join('\n');

    const outputTable =
      firstTableFrom(outputRaw) ||
      [
        '| 필드명 | 타입 | 길이 | 설명 |',
        '|--------|------|------|------|',
        '|  |  |  |  |',
      ].join('\n');

    // 연계 시스템
    const sysName = kv('시스템명', ifaceRaw);
    const method = kv('연계\s*방식', ifaceRaw) || kv('방식', ifaceRaw);
    const url = kv('URL|경로', ifaceRaw);
    const ifaceMd = [
      `- **시스템명:** ${sysName || ''}`,
      `- **연계 방식:** ${method || ''}`,
      `- **URL/경로:** ${url || ''}`,
    ].join('\n');

    // 오류 코드 표
    const errorTable =
      firstTableFrom(errorRaw) ||
      [
        '| 코드 | 메시지 | 설명 |',
        '|------|--------|------|',
        '|  |  |  |',
      ].join('\n');

    // 비고
    const noteMd = noteRaw || '';

    const md = composeDoc(tradeName || '거래 문서', [
      {
        title: '1. 개요',
        body: [
          `- **거래 ID:** ${tradeId || ''}`,
          `- **거래명:** ${tradeName || ''}`,
          `- **작성일:** ${createdAt || ''}`,
          `- **작성자:** ${author || ''}`,
          `- **버전:** ${version || ''}`,
        ].join('\n'),
      },
      { title: '2. 목적', body: purpose || '' },
      { title: '3. 처리 흐름', body: flowMd },
      { title: '4. 입력 데이터', body: inputTable },
      { title: '5. 출력 데이터', body: outputTable },
      { title: '6. 연계 시스템/외부 인터페이스', body: ifaceMd },
      { title: '7. 예외 및 오류 코드', body: errorTable },
      { title: '8. 비고', body: noteMd },
    ]);

    // 간단한 이슈 체크
    const issues: string[] = [];
    if (!tradeId) issues.push('거래 ID 누락');
    if (!tradeName) issues.push('거래명 누락');
    if (!purpose) issues.push('목적 섹션 누락');

    return {
      markdown: md,
      metadata: {
        templateId: 'transaction-spec',
        tradeId,
        tradeName,
        version,
      },
      issues,
    };
  },
};

// PRD (Product Requirements Document) 템플릿
const productRequirementsDoc: TemplateDefinition = {
  id: 'product-requirements-doc',
  name: 'Product Requirements Document (PRD)',
  description: '제품 요구사항 문서 - 비전, 목표, 기능 정의서',
  required: ['Purpose', 'Features'],
  tags: ['prd', 'requirements', 'product'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end = idx + 1 < headings.length ? headings[idx + 1].index : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const purpose = section(/목적|목표|Purpose|Objective/i);
    const features = section(/기능|Features|Requirements/i);
    const userStory = section(/사용자\s*스토리|User\s*Story/i);
    const acceptance = section(/수용\s*기준|Acceptance\s*Criteria/i);

    const md = composeDoc('Product Requirements Document', [
      { title: '1. 목적 및 목표', body: purpose },
      { title: '2. 주요 기능', body: features },
      { title: '3. 사용자 스토리', body: userStory },
      { title: '4. 수용 기준', body: acceptance },
    ]);

    const issues: string[] = [];
    if (!purpose) issues.push('목적 섹션 누락');
    if (!features) issues.push('주요 기능 섹션 누락');

    return {
      markdown: md,
      metadata: { templateId: 'product-requirements-doc' },
      issues,
    };
  },
};

// TRD (Technical Requirements Document) 템플릿
const technicalRequirementsDoc: TemplateDefinition = {
  id: 'technical-requirements-doc',
  name: 'Technical Requirements Document (TRD)',
  description: '기술 요구사항 문서 - 아키텍처, 기술 스택, 구현 방안',
  required: ['Architecture', 'Tech Stack'],
  tags: ['trd', 'technical', 'architecture'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end = idx + 1 < headings.length ? headings[idx + 1].index : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const architecture = section(/아키텍처|Architecture|System\s*Design/i);
    const techStack = section(/기술\s*스택|Tech\s*Stack|Technology/i);
    const implementation = section(/구현\s*방안|Implementation/i);
    const performance = section(/성능\s*요구사항|Performance/i);

    const md = composeDoc('Technical Requirements Document', [
      { title: '1. 시스템 아키텍처', body: architecture },
      { title: '2. 기술 스택', body: techStack },
      { title: '3. 구현 방안', body: implementation },
      { title: '4. 성능 요구사항', body: performance },
    ]);

    const issues: string[] = [];
    if (!architecture) issues.push('아키텍처 섹션 누락');
    if (!techStack) issues.push('기술 스택 섹션 누락');

    return {
      markdown: md,
      metadata: { templateId: 'technical-requirements-doc' },
      issues,
    };
  },
};

// ADR (Architecture Decision Record) 템플릿
const architectureDecisionRecord: TemplateDefinition = {
  id: 'architecture-decision-record',
  name: 'Architecture Decision Record (ADR)',
  description: '아키텍처 의사결정 기록 - 결정 사유, 대안, 결과',
  required: ['Status', 'Context', 'Decision'],
  tags: ['adr', 'architecture', 'decision'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end = idx + 1 < headings.length ? headings[idx + 1].index : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const status = section(/상태|Status/i) || 'Proposed';
    const context = section(/배경|Context|Problem/i);
    const decision = section(/결정|Decision|Solution/i);
    const consequences = section(/결과|Consequences|Impact/i);

    const md = composeDoc('Architecture Decision Record', [
      { title: 'Status', body: status },
      { title: 'Context', body: context },
      { title: 'Decision', body: decision },
      { title: 'Consequences', body: consequences },
    ]);

    const issues: string[] = [];
    if (!context) issues.push('Context 섹션 누락');
    if (!decision) issues.push('Decision 섹션 누락');

    return {
      markdown: md,
      metadata: { templateId: 'architecture-decision-record', status },
      issues,
    };
  },
};

// SOP (Standard Operating Procedure) 템플릿
const standardOperatingProcedure: TemplateDefinition = {
  id: 'standard-operating-procedure',
  name: 'Standard Operating Procedure (SOP)',
  description: '표준 운영 절차서 - 단계별 작업 지침 및 체크리스트',
  required: ['Purpose', 'Procedure'],
  tags: ['sop', 'procedure', 'operations'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end = idx + 1 < headings.length ? headings[idx + 1].index : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const purpose = section(/목적|Purpose|Objective/i);
    const scope = section(/범위|Scope/i);
    const procedure = section(/절차|Procedure|Steps/i);
    const checklist = section(/체크리스트|Checklist/i);

    const md = composeDoc('Standard Operating Procedure', [
      { title: '1. 목적', body: purpose },
      { title: '2. 적용 범위', body: scope },
      { title: '3. 작업 절차', body: procedure },
      { title: '4. 체크리스트', body: checklist },
    ]);

    const issues: string[] = [];
    if (!purpose) issues.push('목적 섹션 누락');
    if (!procedure) issues.push('작업 절차 섹션 누락');

    return {
      markdown: md,
      metadata: { templateId: 'standard-operating-procedure' },
      issues,
    };
  },
};

// 회의록 템플릿
const meetingMinutes: TemplateDefinition = {
  id: 'meeting-minutes',
  name: 'Meeting Minutes',
  description: '회의록 - 참석자, 안건, 결정사항, 액션 아이템',
  required: ['Attendees', 'Agenda'],
  tags: ['meeting', 'minutes'],
  apply: raw => {
    const cleaned = cleanMarkdown(basicSanitize(raw));
    const headings = extractHeadings(cleaned);

    const section = (regex: RegExp) => {
      const idx = headings.findIndex(h => regex.test(h.text));
      if (idx === -1) return '';
      const start = headings[idx].index + 1;
      const end = idx + 1 < headings.length ? headings[idx + 1].index : cleaned.split('\n').length;
      return cleaned.split('\n').slice(start, end).join('\n').trim();
    };

    const attendees = section(/참석자|Attendees|Participants/i);
    const agenda = section(/안건|Agenda|Topics/i);
    const decisions = section(/결정사항|Decisions|Conclusions/i);
    const actions = section(/액션\s*아이템|Action\s*Items|Tasks/i);

    const md = composeDoc('Meeting Minutes', [
      { title: '참석자', body: attendees },
      { title: '회의 안건', body: agenda },
      { title: '결정사항', body: decisions },
      { title: '액션 아이템', body: actions },
    ]);

    const issues: string[] = [];
    if (!attendees) issues.push('참석자 정보 누락');
    if (!agenda) issues.push('회의 안건 누락');

    return {
      markdown: md,
      metadata: { templateId: 'meeting-minutes' },
      issues,
    };
  },
};

const templates: TemplateDefinition[] = [
  productRequirementsDoc,
  technicalRequirementsDoc,
  unitTestDocument,
  transactionSpec
];

export const TemplateRegistry = {
  list(): TemplateDefinition[] {
    return templates;
  },
  get(id: string): TemplateDefinition | undefined {
    return templates.find(t => t.id === id);
  },
  apply(id: string, rawMarkdown: string): TemplateResult {
    const t = this.get(id);
    if (!t)
      return {
        markdown: rawMarkdown,
        metadata: { templateId: 'none' },
        issues: ['Unknown template'],
      };
    return t.apply(rawMarkdown);
  },
  register(def: TemplateDefinition) {
    const exists = templates.some(t => t.id === def.id);
    if (exists) {
      // replace existing
      const idx = templates.findIndex(t => t.id === def.id);
      templates.splice(idx, 1, def);
    } else {
      templates.push(def);
    }
  },
  registerMany(defs: TemplateDefinition[]) {
    defs.forEach(d => this.register(d));
  },
};

import type { Page, Route } from '@playwright/test';

export const posting = {
  postingPublicId: '23400000-0000-4000-8000-000000000010',
  companyName: '솔빛연구소',
  positionName: '프론트엔드 개발자',
};
export const otherPosting = {
  postingPublicId: '23400000-0000-4000-8000-000000000020',
  companyName: '은하연구소',
  positionName: '서버 개발자',
};
export const latest = {
  interview_session_id: '23400000-0000-4000-8000-000000000002',
  started_at: '2026-12-06T16:00:00',
  status: 'REPORT_COMPLETED',
};
export const previous = {
  interview_session_id: '23400000-0000-4000-8000-000000000001',
  started_at: '2026-12-06T09:00:00',
  status: 'REPORT_COMPLETED',
};
export const otherSession = {
  interview_session_id: '23400000-0000-4000-8000-000000000003',
  started_at: '2026-12-02T12:00:00',
  status: 'REPORT_COMPLETED',
};

export const latestReason = '두 가지 구현의 응답 시간을 측정해 비교했습니다.';
export const previousReason = '이전 프로젝트에서 측정한 시간을 설명했습니다.';
export const applicationCompany = '지원서에 기록한 회사';
export const commonCompany = '회원 공통 경력 회사';
export const profileEmail = 'applicant@example.test';

export function detail(
  session: typeof latest,
  postingId: string | null,
  reason: string,
  score: number,
) {
  return {
    ...session,
    posting_public_id: postingId,
    report: {
      skill_analysis: {
        overall_score: score,
        criteria_summary: {
          technical_accuracy: { assessment_status: 'scored', score: 4, rationale: reason },
        },
      },
      culture_analysis: { culture_axis: { x_axis: score === 0 ? -1 : 1, y_axis: 0 } },
    },
  };
}

export const latestDetail = detail(latest, posting.postingPublicId, latestReason, 77);
export const previousDetail = detail(previous, posting.postingPublicId, previousReason, 0);
export const latestUrl = `/reports/${latest.interview_session_id}`;
export const previousUrl = `/reports/${previous.interview_session_id}`;
export const postingApi = `/api/job-postings/${posting.postingPublicId}`;
export const latestApi = `/api/interviews/${latest.interview_session_id}`;
export const previousApi = `/api/interviews/${previous.interview_session_id}`;

const career = {
  experienceId: 1,
  companyName: applicationCompany,
  position: '개발자',
  startDate: '2024-02-01',
  endDate: null,
  duties: '사용자 화면 개발',
  employmentStatus: 'EMPLOYED',
};
export const applicationResume = {
  resumeType: 'APPLICATION',
  postingPublicId: posting.postingPublicId,
  workExperiences: [career],
};

export function fulfillData(route: Route, data: unknown) {
  return route.fulfill({ json: { status: 'OK', code: 200, message: null, data } });
}

export async function mockReportSessions(page: Page, signedIn = true) {
  if (signedIn) {
    await page.addInitScript(() => sessionStorage.setItem('weiver.auth.role', 'APPLICANT'));
  }
  const otherPostingApi = `/api/job-postings/${otherPosting.postingPublicId}`;
  const responses = new Map<string, unknown>([
    ['/api/auth/csrf', { csrfToken: 'mock-csrf' }],
    ['/api/auth/reissue', { accessToken: 'mock-token' }],
    ['/api/home/points', { balance: 300 }],
    [
      '/api/applicants',
      {
        ApplicantDTO: { name: '김예시', email: profileEmail },
        WorkExperienceDTO: [{ ...career, companyName: commonCompany }],
      },
    ],
    ['/api/job-postings', [posting, otherPosting]],
    [postingApi, posting],
    [`${postingApi}/interviews`, [latest, previous]],
    [`${postingApi}/resume`, applicationResume],
    [otherPostingApi, otherPosting],
    [`${otherPostingApi}/interviews`, [otherSession]],
    [
      `${otherPostingApi}/resume`,
      { ...applicationResume, postingPublicId: otherPosting.postingPublicId, workExperiences: [] },
    ],
    [latestApi, latestDetail],
    [previousApi, previousDetail],
    [
      `/api/interviews/${otherSession.interview_session_id}`,
      detail(otherSession, otherPosting.postingPublicId, '다른 공고의 평가입니다.', 45),
    ],
  ]);
  const paths: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET' && path.startsWith('/api/')) paths.push(path);
  });
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    return responses.has(path)
      ? fulfillData(route, responses.get(path))
      : route.fulfill({ status: 404 });
  });
  return paths;
}

import type { Page } from '@playwright/test';

export const reportPostings = [
  {
    postingPublicId: 'c846a78a-6570-4086-99d6-4f04eade05a1',
    companyName: 'Orbit Labs',
    positionName: 'UI 개발자',
    sessions: [
      {
        interview_session_id: '33fa4ecb-02a6-4349-9b94-cef8d0f2c512',
        started_at: '2026-12-05T10:00:00',
        status: 'FINISHED',
      },
      {
        interview_session_id: '33fa4ecb-02a6-4349-9b94-cef8d0f2c511',
        started_at: '2026-11-29T09:30:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
  {
    postingPublicId: 'c846a78a-6570-4086-99d6-4f04eade05a2',
    companyName: '위버',
    positionName: 'Platform Engineer',
    sessions: [
      {
        interview_session_id: '33fa4ecb-02a6-4349-9b94-cef8d0f2c521',
        started_at: '2026-12-03T11:00:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
  {
    postingPublicId: 'c846a78a-6570-4086-99d6-4f04eade05a3',
    companyName: '공개채용',
    positionName: '기획자',
    sessions: [],
  },
  {
    postingPublicId: 'c846a78a-6570-4086-99d6-4f04eade05a4',
    companyName: 'Orbit Labs',
    positionName: 'UI 개발자',
    sessions: [
      {
        interview_session_id: '33fa4ecb-02a6-4349-9b94-cef8d0f2c541',
        started_at: '2026-12-02T14:20:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
];

export async function mockReportApis(page: Page, postings = reportPostings) {
  const requests: string[] = [];
  // 회원 화면 공통 요청 외에는 모두 기록해, 목록에서 호출한 상세 API도 검출한다.
  const reportRequest = (url: URL) =>
    url.pathname.startsWith('/api/') &&
    !url.pathname.startsWith('/api/auth/') &&
    !['/api/applicants', '/api/home/points', '/api/home/postings', '/api/resumes/master'].includes(
      url.pathname,
    );
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (reportRequest(url)) requests.push(url.pathname);
  });
  await page.route(reportRequest, (route) =>
    route.fulfill({ status: 501, json: { message: '예상하지 않은 API 요청입니다.' } }),
  );
  await page.route('**/api/job-postings', (route) =>
    route.fulfill({
      json: {
        data: postings.map(({ postingPublicId, companyName, positionName }) => ({
          postingPublicId,
          companyName,
          positionName,
        })),
      },
    }),
  );
  await page.route('**/api/job-postings/*/interviews', (route) => {
    const id = new URL(route.request().url()).pathname.split('/').at(-2);
    const posting = postings.find(({ postingPublicId }) => postingPublicId === id);
    return posting
      ? route.fulfill({ json: { data: posting.sessions } })
      : route.fulfill({ status: 404, json: { message: '공고를 찾을 수 없습니다.' } });
  });
  return requests;
}

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';

import { reportAnalysisA, reportAnalysisB } from '../fixtures/report-analysis';
import { reportPostingFixtures } from '../fixtures/report-postings';
import { reportDetailHandlers } from './report-detail';

const origin = 'https://mock.example.test/api';
const server = setupServer(...reportDetailHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => sessionStorage.removeItem('weiver.auth.role'));
afterAll(() => server.close());

it('회원 공고의 회차와 공고별 지원서에 같은 공고 ID를 반환한다', async () => {
  sessionStorage.setItem('weiver.auth.role', 'APPLICANT');
  for (const { posting, sessions } of reportPostingFixtures) {
    const url = origin + '/job-postings/' + posting.postingPublicId;
    const post = await fetch(url);
    const resume = await fetch(url + '/resume');
    expect((await post.json()).data).toEqual(posting);
    expect((await resume.json()).data).toMatchObject({
      resumeType: 'APPLICATION',
      postingPublicId: posting.postingPublicId,
      workExperiences: expect.any(Array),
    });
    for (const session of sessions) {
      const response = await fetch(origin + '/interviews/' + session.interview_session_id);
      const { data } = await response.json();
      expect(data).toMatchObject({ ...session, posting_public_id: posting.postingPublicId });
      if (session.status === 'REPORT_COMPLETED') {
        expect(
          data.report.skill_analysis.criteria_summary.technical_accuracy.rationale,
        ).toBeTruthy();
      } else {
        expect(data.report).toBeNull();
      }
    }
  }
});

it('바다데이터의 최신·이전 회차에서 각 회차의 분석만 읽는다', async () => {
  sessionStorage.setItem('weiver.auth.role', 'APPLICANT');
  const sessions =
    reportPostingFixtures.find(({ posting }) => posting.companyName === '바다데이터')?.sessions ??
    [];
  expect(sessions).toHaveLength(2);
  const reports = await Promise.all(
    sessions.map(async ({ interview_session_id }) => {
      const response = await fetch(origin + '/interviews/' + interview_session_id);
      return (await response.json()).data.report;
    }),
  );
  expect(reports).toEqual([reportAnalysisB, reportAnalysisA]);
});

it.each(['/interviews/missing', '/job-postings/missing', '/job-postings/missing/resume'])(
  '%s는 비회원에게 401, 회원에게 404를 돌려준다',
  async (path) => {
    expect((await fetch(origin + path)).status).toBe(401);
    sessionStorage.setItem('weiver.auth.role', 'APPLICANT');
    expect((await fetch(origin + path)).status).toBe(404);
  },
);

import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';

import { reportPostingFixtures } from '../fixtures/report-postings';
import { homeHandlers } from './home';

const server = setupServer(...homeHandlers);
const postingsUrl = 'https://mock.example.test/api/job-postings';
const sessionsUrl = (publicId: string) => `${postingsUrl}/${publicId}/interviews`;

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => sessionStorage.removeItem('weiver.auth.role'));
afterAll(() => server.close());

it('로그인하지 않으면 공고·회차 모두 401을 반환한다', async () => {
  const sessions = sessionsUrl(reportPostingFixtures[0].posting.postingPublicId);
  expect((await fetch(postingsUrl)).status).toBe(401);
  expect((await fetch(sessions)).status).toBe(401);
});

it('회원에게 공고별 회차를 원래 순서로 반환하고 없는 공고와 0회 공고를 구분한다', async () => {
  sessionStorage.setItem('weiver.auth.role', 'APPLICANT');
  const response = await fetch(postingsUrl);
  expect(response.status).toBe(200);
  expect((await response.json()).data).toEqual(reportPostingFixtures.map(({ posting }) => posting));

  for (const { posting, sessions } of reportPostingFixtures) {
    const response = await fetch(sessionsUrl(posting.postingPublicId));
    expect(response.status).toBe(200);
    const { data } = await response.json();
    expect(data).toEqual(sessions);
    for (const session of data) {
      expect(session).not.toHaveProperty('report');
    }
  }

  expect((await fetch(sessionsUrl('322961d6-883c-40cf-9ce4-497e0e4ef625'))).status).toBe(404);
});

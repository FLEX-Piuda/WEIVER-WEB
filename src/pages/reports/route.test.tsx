import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { apiRequest } from '@/lib/api-client';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';

import ReportsRoute from './route';

vi.mock('@/lib/api-client', () => ({ apiRequest: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

it('목록을 떠나면 진행 중인 회원 공고와 회차 조회의 공유 신호를 취소한다', async () => {
  const pendingSessions = Promise.withResolvers<{ data: [] }>();
  const request = vi.mocked(apiRequest);
  request
    .mockResolvedValueOnce({
      data: [{ postingPublicId: 'a', companyName: '모래소프트', positionName: '개발자' }],
    })
    .mockReturnValueOnce(pendingSessions.promise);

  const view = render(
    <MemoryRouter>
      <ReportsRoute />
    </MemoryRouter>,
  );
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(screen.getByRole('searchbox')).toBeDisabled();
  const signal = request.mock.calls[0][1]?.signal;
  expect(request).toHaveBeenLastCalledWith('/api/job-postings/a/interviews', { signal });
  expect(signal?.aborted).toBe(false);
  view.unmount();
  expect(signal?.aborted).toBe(true);
  pendingSessions.resolve({ data: [] });
});

it('회원 응답으로 검색하고 선택해도 목록 라우트는 상세 API를 추가 호출하지 않는다', async () => {
  const user = userEvent.setup();
  const request = vi.mocked(apiRequest);
  request
    .mockResolvedValueOnce({
      data: [{ postingPublicId: 'b', companyName: '모래소프트', positionName: 'Engineer' }],
    })
    .mockResolvedValueOnce({
      data: [
        { interview_session_id: 'b-1', started_at: '2026-12-01T12:00:00', status: 'FINISHED' },
      ],
    });
  const router = createMemoryRouter(
    [
      { path: '/reports', element: <ReportsRoute /> },
      { path: '/reports/:sessionId', element: <p>선택 회차</p> },
    ],
    { initialEntries: ['/reports'] },
  );
  render(<RouterProvider router={router} />);
  const cardAction = await screen.findByRole('button', {
    name: '모래소프트 Engineer 리포트 확인하기',
  });
  await user.type(screen.getByRole('searchbox'), ' eng ');
  await user.click(cardAction);

  expect(router.state.location.pathname).toBe('/reports/b-1');
  expect(request).toHaveBeenCalledTimes(2);
});

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiRequest } from '../api-client';
import { loadPostingInterviews, loadPostingReports } from '../reports-api';

vi.mock('../api-client', () => ({ apiRequest: vi.fn() }));

const request = vi.mocked(apiRequest);
const name = { companyName: '모래소프트', positionName: '개발자' };
const recent = {
  interview_session_id: 'session-2',
  started_at: '2026-12-06T09:00:00.123456',
  status: 'FINISHED',
};
const older = {
  interview_session_id: 'session-1',
  started_at: '2026-12-05T09:00:00',
  status: 'REPORT_COMPLETED',
};

describe('공고별 리포트 조회', () => {
  beforeEach(() => request.mockReset());

  it('단일 공고의 요청 신호와 시간대 없는 시각·회차 ID·상태·응답 순서를 보존한다', async () => {
    const signal = new AbortController().signal;
    request.mockResolvedValue({ data: [recent, older] });

    await expect(loadPostingInterviews('posting-1', signal)).resolves.toEqual([
      { interviewSessionId: 'session-2', startedAt: recent.started_at, status: 'FINISHED' },
      { interviewSessionId: 'session-1', startedAt: older.started_at, status: 'REPORT_COMPLETED' },
    ]);
    expect(request).toHaveBeenCalledWith('/api/job-postings/posting-1/interviews', { signal });
  });

  it('회차가 역순으로 도착해도 동명 공고를 공개 ID로 구별하고 0회 공고를 제외한다', async () => {
    const signal = new AbortController().signal;
    const first = Promise.withResolvers<{ data: (typeof recent)[] }>();
    request
      .mockResolvedValueOnce({
        data: ['a', 'b', 'c'].map((postingPublicId) => ({ ...name, postingPublicId })),
      })
      .mockReturnValueOnce(first.promise)
      .mockResolvedValueOnce({ data: [older] })
      .mockResolvedValueOnce({ data: [] });
    const loading = loadPostingReports(signal);
    await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(4));
    first.resolve({ data: [recent] });

    const reports = await loading;
    expect(
      reports.map(({ postingPublicId, sessions }) => [
        postingPublicId,
        sessions[0].interviewSessionId,
      ]),
    ).toEqual([
      ['a', 'session-2'],
      ['b', 'session-1'],
    ]);
    expect(request.mock.calls).toEqual([
      ['/api/job-postings', { signal }],
      ...['a', 'b', 'c'].map((id) => [`/api/job-postings/${id}/interviews`, { signal }]),
    ]);
  });

  it('공고가 없으면 회차 요청을 생략한다', async () => {
    request.mockResolvedValueOnce({ data: [] });
    await expect(loadPostingReports()).resolves.toEqual([]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('일부 회차 조회 실패는 빈 배열로 변환하지 않는다', async () => {
    const error = new Error('공고 회차 조회 실패');
    request
      .mockResolvedValueOnce({ data: [{ ...name, postingPublicId: 'a' }] })
      .mockRejectedValueOnce(error);
    await expect(loadPostingReports()).rejects.toBe(error);
  });
});

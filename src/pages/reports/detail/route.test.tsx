import { createMemoryRouter, RouterProvider } from 'react-router';
import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiRequest } from '@/lib/api-client';
import { loadPostingInterviews, loadPostingReports } from '@/lib/reports-api';
import ReportsRoute from '../route';
import { ReportNavigationLayout } from '../report-navigation';

import { ReportAnalysisBody } from './analysis-body';
import {
  loadReportCareers,
  loadReportDetail,
  loadReportPosting,
  loadReportProfile,
} from '@/lib/report-detail-api';
import ReportDetailRoute from './route';

vi.mock('@/lib/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/api-client')>()),
  apiRequest: vi.fn(),
}));
vi.mock('@/lib/reports-api', { spy: true });
vi.mock('@/lib/report-detail-api', { spy: true });
vi.mock('./analysis-body', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./analysis-body')>();
  return { ReportAnalysisBody: vi.fn(actual.ReportAnalysisBody) };
});

const latestId = '23400000-0000-4000-8000-000000000002';
const olderId = '23400000-0000-4000-8000-000000000001';
const postingId = '23400000-0000-4000-8000-000000000010';
const sessions = [latestId, olderId].map((id, index) => ({
  interviewSessionId: id,
  startedAt: index === 0 ? '2026-12-06T09:30:00' : '2026-12-03T13:00:00',
  status: 'REPORT_COMPLETED',
}));
const olderReason = '이전 회차에서는 테스트 전략을 설명했습니다.';
const latestReason = '최근 회차에서는 캐시 무효화 근거를 설명했습니다.';

function sessionReport(reason: string) {
  return {
    skill_analysis: {
      overall_score: 84,
      criteria_summary: {
        technical_accuracy: { assessment_status: 'scored', score: 4, rationale: reason },
      },
    },
    culture_analysis: { culture_axis: { x_axis: 0.2, y_axis: -0.5 } },
  };
}

const latestDetail = {
  ...sessions[0],
  postingPublicId: postingId,
  report: sessionReport(latestReason),
};
const olderDetail = {
  ...sessions[1],
  postingPublicId: postingId,
  report: sessionReport(olderReason),
};

function openReport(sessionId: string | null = latestId) {
  const router = createMemoryRouter(
    [
      {
        element: <ReportNavigationLayout />,
        children: [
          { path: '/reports/:interviewSessionId', element: <ReportDetailRoute /> },
          { path: '/reports', element: <ReportsRoute /> },
        ],
      },
      { path: '/login', element: <h1>로그인 화면</h1> },
    ],
    { initialEntries: [sessionId === null ? '/reports' : `/reports/${sessionId}`] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

function expectNoPostingLookups() {
  expect(loadPostingInterviews).not.toHaveBeenCalled();
  expect(loadReportPosting).not.toHaveBeenCalled();
  expect(loadReportCareers).not.toHaveBeenCalled();
}

beforeAll(() => vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true));
afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.mocked(loadReportDetail).mockImplementation(async (id) =>
    id === latestId ? latestDetail : olderDetail,
  );
  vi.mocked(loadPostingReports).mockResolvedValue([
    {
      postingPublicId: postingId,
      companyName: '솔빛연구소',
      positionName: '프론트엔드 개발자',
      sessions,
    },
  ]);
  vi.mocked(loadPostingInterviews).mockResolvedValue(sessions);
  vi.mocked(loadReportPosting).mockResolvedValue({
    companyName: '솔빛연구소',
    positionName: '프론트엔드 개발자',
  });
  vi.mocked(loadReportProfile).mockResolvedValue({
    name: '김예시',
    email: 'member@example.test',
    photoUrl: null,
    phoneNumber: null,
  });
  vi.mocked(loadReportCareers).mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe('상세 라우트와 회차 선택', () => {
  it('목록에서 확인한 공고의 회차를 왕복할 때 공고·회차를 다시 조회하지 않고 프로필·지원서를 재사용한다', async () => {
    const user = userEvent.setup();
    vi.mocked(loadPostingInterviews).mockRejectedValue(new ApiError('회차 목록 조회 실패', 503));
    vi.mocked(loadReportPosting).mockRejectedValue(new ApiError('공고명 조회 실패', 503));
    const router = openReport(null);
    await user.click(await screen.findByRole('button', { name: /솔빛연구소.*리포트 확인하기/ }));
    expect(await screen.findByText(latestReason)).toBeVisible();
    expect(await screen.findByRole('combobox', { name: '면접 회차' })).toHaveTextContent('2회차');
    await act(() => router.navigate(`/reports/${olderId}`));
    expect(await screen.findByText(olderReason)).toBeVisible();
    expect(screen.getByRole('combobox', { name: '면접 회차' })).toHaveTextContent('1회차');
    await act(() => router.navigate(`/reports/${latestId}`));
    expect(await screen.findByText(latestReason)).toBeVisible();
    expect(screen.getByRole('combobox', { name: '면접 회차' })).toHaveTextContent('2회차');
    expect(screen.getByText('member@example.test')).toBeVisible();
    expect(await screen.findByText(/등록된 경력이 없어요/)).toBeVisible();
    expect(loadPostingReports).toHaveBeenCalledTimes(1);
    expect(loadPostingInterviews).not.toHaveBeenCalled();
    expect(loadReportPosting).not.toHaveBeenCalled();
    expect(loadReportProfile).toHaveBeenCalledTimes(1);
    expect(loadReportCareers).toHaveBeenCalledTimes(1);
  });

  it('상세가 다른 공고를 가리키면 그 공고의 이름·회차·지원서를 서버에서 읽는다', async () => {
    const user = userEvent.setup();
    const otherId = '23400000-0000-4000-8000-000000000003';
    const otherPosting = '23400000-0000-4000-8000-000000000020';
    const otherSession = { ...sessions[0], interviewSessionId: otherId };
    const otherReason = '다른 공고의 평가 사유입니다.';
    const career = {
      experienceId: 1,
      companyName: '첫 공고 경력',
      position: null,
      startDate: null,
      endDate: null,
      duties: null,
      employmentStatus: null,
    };
    vi.mocked(loadReportDetail).mockImplementation(async (id) =>
      id === otherId
        ? { ...otherSession, postingPublicId: otherPosting, report: sessionReport(otherReason) }
        : latestDetail,
    );
    vi.mocked(loadPostingInterviews).mockImplementation(async (id) =>
      id === otherPosting ? [otherSession] : sessions,
    );
    vi.mocked(loadReportPosting).mockImplementation(async (id) => ({
      companyName: id === otherPosting ? '두 번째 공고 회사' : '솔빛연구소',
      positionName: '개발자',
    }));
    vi.mocked(loadReportCareers).mockImplementation(async (id) =>
      id === otherPosting ? [{ ...career, companyName: '두 번째 공고 경력' }] : [career],
    );
    const router = openReport(null);
    await user.click(await screen.findByRole('button', { name: /솔빛연구소.*리포트 확인하기/ }));
    expect(await screen.findByText('첫 공고 경력')).toBeVisible();
    expect(screen.getByRole('combobox', { name: '면접 회차' })).toHaveTextContent('2회차');

    await act(() => router.navigate(`/reports/${otherId}`));
    expect(await screen.findByText(otherReason)).toBeVisible();
    expect(await screen.findByText('두 번째 공고 경력')).toBeVisible();
    expect(screen.getByText('두 번째 공고 회사')).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText('솔빛연구소')).not.toBeInTheDocument();
    expect(screen.queryByText('첫 공고 경력')).not.toBeInTheDocument();
    expect(loadReportProfile).toHaveBeenCalledTimes(1);
    expect(vi.mocked(loadPostingInterviews).mock.calls.map(([id]) => id)).toEqual([otherPosting]);
    expect(vi.mocked(loadReportPosting).mock.calls.map(([id]) => id)).toEqual([otherPosting]);
    expect(vi.mocked(loadReportCareers).mock.calls.map(([id]) => id)).toEqual([
      postingId,
      otherPosting,
    ]);
  });

  it('키보드로 바꾼 분석 탭에 URL의 회차와 같은 report를 전달하고 새 조회를 만들지 않는다', async () => {
    const user = userEvent.setup();
    const router = openReport();
    await screen.findByText(latestReason);
    const summary = screen.getByRole('tab', { name: /요약/ });
    const skill = screen.getByRole('tab', { name: /스킬핏/ });
    const culture = screen.getByRole('tab', { name: /컬처핏/ });
    await user.click(summary);
    await user.keyboard('{ArrowRight}');
    expect(skill).toHaveFocus();
    expect(skill).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', skill.id);
    expect(vi.mocked(ReportAnalysisBody).mock.lastCall?.[0]).toEqual(
      expect.objectContaining({
        tab: 'skill',
        interviewSessionId: latestId,
        report: latestDetail.report,
      }),
    );
    await user.keyboard('{End}');
    expect(culture).toHaveFocus();
    expect(vi.mocked(ReportAnalysisBody).mock.lastCall?.[0]).toEqual(
      expect.objectContaining({
        tab: 'culture',
        interviewSessionId: latestId,
        report: latestDetail.report,
      }),
    );
    await act(() => router.navigate(`/reports/${olderId}`));
    await waitFor(() =>
      expect(vi.mocked(ReportAnalysisBody).mock.lastCall?.[0]).toEqual(
        expect.objectContaining({
          tab: 'culture',
          interviewSessionId: olderId,
          report: olderDetail.report,
        }),
      ),
    );
    const olderCulture = screen.getByRole('tab', { name: /컬처핏/ });
    expect(olderCulture).toHaveAttribute('aria-selected', 'true');
    await user.click(olderCulture);
    await user.keyboard('{Home}');
    expect(await screen.findByText(olderReason)).toBeVisible();
    expect(loadReportDetail).toHaveBeenCalledTimes(2);
    expect(router.state.location.pathname).toBe(`/reports/${olderId}`);
  });

  it('이전 URL의 응답이 뒤늦게 도착해도 현재 세션의 본문과 보조 조회에 반영하지 않는다', async () => {
    let releaseLatest!: (value: typeof latestDetail) => void;
    vi.mocked(loadReportDetail).mockReturnValueOnce(
      new Promise((resolve) => {
        releaseLatest = resolve;
      }),
    );
    const router = openReport();
    await waitFor(() => expect(loadReportDetail).toHaveBeenCalledTimes(1));
    expectNoPostingLookups();
    await act(() => router.navigate(`/reports/${olderId}`));
    expect(await screen.findByText(olderReason)).toBeVisible();
    await act(async () => {
      releaseLatest({ ...latestDetail, postingPublicId: 'other-posting' });
    });
    expect(screen.getByText(olderReason)).toBeVisible();
    expect(screen.queryByText(latestReason)).not.toBeInTheDocument();
    expect(vi.mocked(loadPostingInterviews).mock.calls.map(([id]) => id)).toEqual([postingId]);
  });

  it('새 회차의 로딩 중에는 이전 평가를 숨기고 뒤로 가면 주소의 회차를 복원한다', async () => {
    const router = openReport();
    expect(await screen.findByText(latestReason)).toBeVisible();
    let releaseOlder!: (value: typeof olderDetail) => void;
    vi.mocked(loadReportDetail).mockReturnValueOnce(
      new Promise((resolve) => {
        releaseOlder = resolve;
      }),
    );
    await act(() => router.navigate(`/reports/${olderId}`));
    expect(screen.getByRole('status')).toHaveTextContent(/불러오고 있어요/);
    expect(screen.queryByText(latestReason)).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
    await act(async () => {
      releaseOlder(olderDetail);
    });
    expect(await screen.findByText(olderReason)).toBeVisible();
    await act(async () => {
      await router.navigate(-1);
    });
    expect(await screen.findByText(latestReason)).toBeVisible();
    expect(screen.queryByText(olderReason)).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe(`/reports/${latestId}`);
  });

  it('공고 연결이 없는 직접 접속에서는 상세 원문만 읽고 목록에 복귀한다', async () => {
    const user = userEvent.setup();
    vi.mocked(loadReportDetail).mockResolvedValue({ ...olderDetail, postingPublicId: null });
    openReport(olderId);
    expect(await screen.findByText(olderReason)).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText('member@example.test')).not.toBeInTheDocument();
    expectNoPostingLookups();
    await user.click(screen.getByRole('link', { name: /리포트 목록/ }));
    expect(await screen.findByRole('heading', { name: '역량 리포트' })).toBeVisible();
  });

  it('공고에 한 회차만 있으면 시작 시각과 회차 번호를 표시한다', async () => {
    vi.mocked(loadPostingInterviews).mockResolvedValue([sessions[0]]);
    openReport();
    expect(await screen.findByText(/2026-12-06 09:30.*1회차/)).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('공고가 사라지면 회차 선택을 감추고 선택된 세션의 평가는 유지한다', async () => {
    vi.mocked(loadReportPosting).mockRejectedValue(new ApiError('없는 공고', 404));
    openReport();
    expect(await screen.findByText(/회차 정보를 확인할 수 없/)).toBeVisible();
    expect(screen.getByText(latestReason)).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('현재 세션이 공고 회차 목록에 없으면 선택기 없이 원래 평가와 복귀 경로를 제공한다', async () => {
    vi.mocked(loadPostingInterviews).mockResolvedValue([sessions[1]]);
    openReport();
    expect(await screen.findByText(latestReason)).toBeVisible();
    expect(await screen.findByText(/회차 정보를 확인할 수 없/)).toBeVisible();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /리포트 목록/ })).toHaveAttribute('href', '/reports');
  });
});

describe('분석 행이 없는 세션', () => {
  it.each([
    ['STARTED', '아직 이 회차의 분석 결과가 없어요.'],
    ['WAITING_FOR_QUESTION', '아직 이 회차의 분석 결과가 없어요.'],
    ['QUESTION_READY', '아직 이 회차의 분석 결과가 없어요.'],
    ['FINISHED', '아직 이 회차의 분석 결과가 없어요.'],
    ['TRANSCRIPT_SAVE_REQUESTED', '이 회차의 리포트를 준비하고 있어요.'],
    ['TRANSCRIPT_SAVED', '이 회차의 리포트를 준비하고 있어요.'],
    ['REPORT_REQUESTED', '이 회차의 리포트를 준비하고 있어요.'],
    ['FAILED', '이 회차의 리포트를 생성하지 못했어요.'],
    ['REPORT_COMPLETED', '이 회차의 결과가 제공되지 않았어요.'],
    ['FUTURE_STATUS', '이 회차의 결과가 제공되지 않았어요.'],
  ])('%s 상태에서 해당 안내와 회차 선택을 제공한다', async (status, message) => {
    vi.mocked(loadReportDetail).mockResolvedValue({ ...latestDetail, status, report: null });
    openReport();
    expect(await screen.findByText(message)).toBeVisible();
    expect(await screen.findByRole('combobox', { name: '면접 회차' })).toBeEnabled();
    const panel = screen.getByRole('complementary', { name: '선택 회차 평가 정보' });
    expect(within(panel).getAllByText('미제공').length).toBeGreaterThanOrEqual(2);
  });
});

describe('오류 복구와 접근 제어', () => {
  it('형식 오류는 상세나 보조 자료를 요청하지 않는다', async () => {
    const adapter =
      await vi.importActual<typeof import('@/lib/report-detail-api')>('@/lib/report-detail-api');
    vi.mocked(loadReportDetail).mockImplementation(adapter.loadReportDetail);
    openReport('bad-id');
    expect(await screen.findByRole('alert')).toHaveTextContent('리포트를 찾을 수 없어요');
    expect(apiRequest).not.toHaveBeenCalled();
    expectNoPostingLookups();
  });

  it.each([
    [403, /권한/],
    [404, /리포트를 찾을 수 없어요/],
  ] as const)(
    '상세 %i에서 별도 데이터를 읽지 않고 목록 링크를 유지한다',
    async (status, message) => {
      vi.mocked(loadReportDetail).mockRejectedValue(new ApiError('상세 오류', status));
      openReport();
      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByRole('link', { name: /리포트 목록/ })).toHaveAttribute('href', '/reports');
      expectNoPostingLookups();
    },
  );

  it('상세 401에서 로그인으로 이동하고 보강을 요청하지 않는다', async () => {
    vi.mocked(loadReportDetail).mockRejectedValue(new ApiError('로그인이 필요합니다', 401));
    openReport();
    expect(await screen.findByRole('heading', { name: '로그인 화면' })).toBeVisible();
    expectNoPostingLookups();
  });

  it('네트워크 장애 뒤 상세를 다시 요청해 같은 주소의 평가를 읽는다', async () => {
    const user = userEvent.setup();
    vi.mocked(loadReportDetail).mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const router = openReport();
    expect(await screen.findByRole('alert')).toBeVisible();
    expectNoPostingLookups();
    await user.click(screen.getByRole('button', { name: /다시 시도/ }));
    expect(await screen.findByText(latestReason)).toBeVisible();
    expect(vi.mocked(loadReportDetail).mock.calls.map(([id]) => id)).toEqual([latestId, latestId]);
    expect(router.state.location.pathname).toBe(`/reports/${latestId}`);
  });

  it('경력 로딩 실패로는 평가가 사라지지 않고, 재시도는 실패한 경력만 조회한다', async () => {
    const user = userEvent.setup();
    vi.mocked(loadReportCareers).mockRejectedValueOnce(new ApiError('경력 조회 오류', 503));
    openReport();
    expect(await screen.findByText(latestReason)).toBeVisible();
    await user.click(await screen.findByRole('button', { name: /다시 시도/ }));
    expect(await screen.findByText(/등록된 경력이 없어요/)).toBeVisible();
    expect(loadReportDetail).toHaveBeenCalledTimes(1);
    expect(loadReportCareers).toHaveBeenCalledTimes(2);
    expect(loadPostingInterviews).toHaveBeenCalledTimes(1);
    expect(loadReportProfile).toHaveBeenCalledTimes(1);
  });

  it('보조 요청에서 재발급이 거절되면 기존 평가도 해제하고 로그인으로 이동한다', async () => {
    vi.mocked(loadReportCareers).mockRejectedValue(
      new ApiError('재발급 실패', 403, undefined, undefined, { isReissueFailure: true }),
    );
    openReport();
    expect(await screen.findByRole('heading', { name: '로그인 화면' })).toBeVisible();
    expect(screen.queryByText(latestReason)).not.toBeInTheDocument();
    expect(screen.queryByText('member@example.test')).not.toBeInTheDocument();
  });
});

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  getInterviewRemaining,
  requestInterviewAnalysis,
  reportInterviewError,
} from '@/lib/interview-api';
import { reissueAccessToken } from '@/lib/auth-api';
import { ApiError } from '@/lib/api-client';
import { useInterviewStore } from '@/store/interview-store';
import type { InterviewDeviceChecks } from '@/hooks/use-interview-device-checks';

import { InterviewSession } from './session';

vi.mock('@/lib/auth-token', () => ({ getAccessToken: () => 'test-token' }));
vi.mock('@/lib/auth-api', () => ({ reissueAccessToken: vi.fn() }));
vi.mock('@/lib/interview-api', () => ({
  requestInterviewAnalysis: vi.fn(),
  reportInterviewError: vi.fn(),
  submitInterviewAnswerAudio: vi.fn(),
  getInterviewRemaining: vi.fn(),
}));
vi.mock('@/hooks/use-interview-websocket', () => {
  const socket = { connect: vi.fn(), disconnect: vi.fn(), finishInterview: vi.fn() };
  return { useInterviewWebSocket: () => socket };
});

const device = {
  status: 'ready' as const,
  stream: null,
  deviceId: 'default',
  devices: [],
  error: null,
};
const devices: InterviewDeviceChecks = {
  camera: device,
  microphone: device,
  hasSound: true,
  level: { current: 0 },
  requestCamera: vi.fn(),
  requestMicrophone: vi.fn(),
  releaseDevices: vi.fn(),
};

beforeEach(() => {
  vi.clearAllMocks();
  useInterviewStore.getState().reset();
  useInterviewStore.getState().setSessionStarted('session-226');
  useInterviewStore.getState().setFinished('session-226');
});
afterEach(() => {
  cleanup();
  useInterviewStore.getState().reset();
});

function renderFinished() {
  const onComplete = vi.fn();
  render(
    <MemoryRouter>
      <InterviewSession
        companyName="선택한 기업"
        positionName="선택한 직무"
        devices={devices}
        onComplete={onComplete}
        onExit={vi.fn()}
      />
    </MemoryRouter>,
  );
  return onComplete;
}

describe('면접 완료 연결', () => {
  it('닫은 신고 요청이 처리되기 전에는 완료로 이동하지 않고 실패 후 재시도를 유지한다', async () => {
    useInterviewStore.getState().setStatus('SUBSCRIBED');
    let reject!: (reason: Error) => void;
    vi.mocked(reportInterviewError).mockReturnValueOnce(
      new Promise((_, fail) => {
        reject = fail;
      }),
    );
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    fireEvent.change(screen.getByLabelText('오류 내용'), { target: { value: '마지막 질문 오류' } });
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    act(() => {
      useInterviewStore.getState().setFinished('session-226');
    });
    expect(screen.getByRole('button', { name: '면접 완료' })).toBeDisabled();
    expect(onComplete).not.toHaveBeenCalled();
    await act(async () => reject(new Error('offline')));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByLabelText('오류 내용')).toHaveValue('마지막 질문 오류');
    expect(screen.getByRole('button', { name: '확인' })).toBeEnabled();
  });
  it('인증 갱신의 통신 실패는 세션과 명시적 완료 재시도를 유지한다', async () => {
    vi.mocked(requestInterviewAnalysis).mockRejectedValueOnce(new ApiError('expired', 401));
    vi.mocked(reissueAccessToken).mockRejectedValueOnce(new TypeError('offline'));
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('로그인을 갱신하지 못했어요.'),
    );
    expect(useInterviewStore.getState().status).toBe('FINISHED');
    expect(screen.getByRole('button', { name: '면접 완료' })).toBeEnabled();
    expect(onComplete).not.toHaveBeenCalled();
  });
  it('이미 분석이 접수됐으면 잔여 횟수를 갱신하고 완료한다', async () => {
    vi.mocked(requestInterviewAnalysis).mockRejectedValueOnce(
      new ApiError('already', 409, 'INTERVIEW_ANALYSIS_ALREADY_REQUESTED'),
    );
    vi.mocked(getInterviewRemaining).mockResolvedValueOnce(undefined as never);
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
    expect(getInterviewRemaining).toHaveBeenCalledOnce();
    expect(devices.releaseDevices).toHaveBeenCalled();
  });

  it('이전 화면의 늦은 완료 응답이 새 세션을 초기화하거나 이동시키지 않는다', async () => {
    let resolve!: (value: never) => void;
    vi.mocked(requestInterviewAnalysis).mockReturnValueOnce(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    cleanup();
    useInterviewStore.getState().reset();
    useInterviewStore.getState().setSessionStarted('session-new');
    await act(async () => resolve(undefined as never));
    expect(onComplete).not.toHaveBeenCalled();
    expect(useInterviewStore.getState().interviewSessionId).toBe('session-new');
  });

  it('401이면 인증만 갱신하고 다음 명시적 클릭으로 분석을 재요청한다', async () => {
    vi.mocked(requestInterviewAnalysis).mockRejectedValueOnce(new ApiError('expired', 401));
    vi.mocked(reissueAccessToken).mockResolvedValueOnce(undefined as never);
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('로그인을 갱신했어요.'),
    );
    expect(requestInterviewAnalysis).toHaveBeenCalledTimes(1);
    expect(reissueAccessToken).toHaveBeenCalledOnce();
    vi.mocked(requestInterviewAnalysis).mockResolvedValueOnce(undefined as never);
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
  });

  it('마지막 질문 중 작성한 신고는 종료 이벤트가 와도 유지한다', () => {
    useInterviewStore.getState().setStatus('SUBSCRIBED');
    renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    fireEvent.change(screen.getByLabelText('오류 내용'), {
      target: { value: '마지막 질문 음성이 들리지 않아요.' },
    });
    act(() => {
      useInterviewStore.getState().setFinished('session-226');
    });
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByLabelText('오류 내용')).toHaveValue('마지막 질문 음성이 들리지 않아요.');
  });

  it('현재 세션의 분석 요청이 성공해야 이동하고 중복 요청하지 않는다', async () => {
    let resolve!: (value: Awaited<ReturnType<typeof requestInterviewAnalysis>>) => void;
    vi.mocked(requestInterviewAnalysis).mockReturnValue(
      new Promise((done) => {
        resolve = done;
      }),
    );
    const onComplete = renderFinished();
    expect(screen.getByText('선택한 기업 선택한 직무 · 기술 면접')).toBeVisible();
    const button = screen.getByRole('button', { name: '면접 완료' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(requestInterviewAnalysis).toHaveBeenCalledExactlyOnceWith(
      'session-226',
      expect.any(AbortSignal),
    );
    expect(onComplete).not.toHaveBeenCalled();
    await act(async () =>
      resolve({
        status: 'OK',
        code: 200,
        message: 'OK',
        data: {
          interview_session_id: 'session-226',
          status: 'TRANSCRIPT_SAVE_REQUESTED',
          next_available_interview_at: '',
        },
      }),
    );
    expect(onComplete).toHaveBeenCalledOnce();
    expect(useInterviewStore.getState().status).toBe('IDLE');
  });

  it('분석 요청 실패 시 세션을 유지하고 완료 버튼으로 재시도한다', async () => {
    vi.mocked(requestInterviewAnalysis).mockRejectedValueOnce(new Error('network'));
    const onComplete = renderFinished();
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('면접 완료 요청에 실패했어요.'),
    );
    expect(useInterviewStore.getState().interviewSessionId).toBe('session-226');
    expect(onComplete).not.toHaveBeenCalled();
    vi.mocked(requestInterviewAnalysis).mockResolvedValueOnce({
      status: 'OK',
      code: 200,
      message: 'OK',
      data: {
        interview_session_id: 'session-226',
        status: 'TRANSCRIPT_SAVE_REQUESTED',
        next_available_interview_at: '',
      },
    });
    fireEvent.click(screen.getByRole('button', { name: '면접 완료' }));
    await waitFor(() => expect(onComplete).toHaveBeenCalledOnce());
  });
});

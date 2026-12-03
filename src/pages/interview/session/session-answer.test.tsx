import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useInterviewStore } from '@/store/interview-store';
import { InterviewSession } from './session';

const recorder = vi.hoisted(() => ({
  status: 'idle',
  isRecording: false,
  elapsedSeconds: 42,
  start: vi.fn(),
  stop: vi.fn(),
  cancel: vi.fn(),
}));
const upload = vi.hoisted(() => ({
  phase: 'idle',
  message: null,
  submit: vi.fn(),
  resubmit: vi.fn(),
  discardAndRerecord: vi.fn(),
  clearMessage: vi.fn(),
}));
const playback = vi.hoisted(() => ({
  play: vi.fn(),
  stop: vi.fn(),
  isPlaying: false,
  isBlocked: false,
}));
vi.mock('@/hooks/use-audio-recorder', () => ({ useAudioRecorder: () => recorder }));
vi.mock('@/hooks/use-answer-audio-upload', () => ({ useAnswerAudioUpload: () => upload }));
vi.mock('@/hooks/use-interview-question-audio', () => ({
  useInterviewQuestionAudio: () => playback,
}));
vi.mock('@/hooks/use-interview-websocket', () => {
  const socket = { connect: vi.fn(), disconnect: vi.fn(), finishInterview: vi.fn() };
  return { useInterviewWebSocket: () => socket };
});
vi.mock('@/lib/auth-token', () => ({ getAccessToken: () => 'token' }));

function view(microphoneStatus: 'ready' | 'requesting' = 'ready') {
  const device = {
    status: 'ready' as const,
    stream: null,
    deviceId: 'selected-mic',
    devices: [],
    error: null,
  };
  return (
    <MemoryRouter>
      <InterviewSession
        companyName="위버"
        positionName="개발"
        devices={{
          camera: device,
          microphone: { ...device, status: microphoneStatus },
          hasSound: true,
          level: { current: 0 },
          requestCamera: vi.fn(),
          requestMicrophone: vi.fn(),
          releaseDevices: vi.fn(),
        }}
        onComplete={vi.fn()}
        onExit={vi.fn()}
      />
    </MemoryRouter>
  );
}
beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(recorder, { status: 'idle', isRecording: false });
  upload.phase = 'idle';
  playback.isPlaying = false;
  useInterviewStore.getState().reset();
  useInterviewStore.getState().setSessionStarted('session-answer');
  useInterviewStore.getState().setQuestion({
    type: 'QUESTION_READY',
    interview_session_id: 'session-answer',
    status: 'QUESTION_READY',
    question_code: 'S_001',
    sequence: 1,
    question: '질문입니다.',
    message: null,
    audio_url: null,
    audio_status: null,
  });
});
afterEach(() => {
  cleanup();
  useInterviewStore.getState().reset();
});

describe('답변과 서버 연결 상태', () => {
  it('마이크 시작 중 연결이 변경되면 이전 시작 요청을 취소한다', () => {
    recorder.status = 'starting';
    const { rerender } = render(view());
    recorder.cancel.mockClear();
    rerender(view('requesting'));
    expect(recorder.cancel).toHaveBeenCalled();
  });

  it('정상 수락된 답변의 경과 시간은 같은 질문에서 유지한다', () => {
    render(view());
    recorder.cancel.mockClear();
    act(() =>
      useInterviewStore
        .getState()
        .setAnswerAccepted({ sessionId: 'session-answer', questionCode: 'S_001', sequence: 1 }),
    );
    expect(recorder.cancel).not.toHaveBeenCalled();
    expect(screen.getByText('00:42')).toBeVisible();
  });
  it('WebSocket 재연결 중에도 녹음 중인 답변을 REST로 제출한다', async () => {
    Object.assign(recorder, { status: 'recording', isRecording: true });
    recorder.stop.mockResolvedValueOnce({
      blob: new Blob(['answer']),
      mimeType: 'audio/webm',
      durationMs: 2000,
    });
    upload.submit.mockResolvedValueOnce('none');
    useInterviewStore.getState().setStatus('RECONNECTING');
    render(view());
    const button = screen.getByRole('button', { name: '답변 완료' });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    await waitFor(() => expect(upload.submit).toHaveBeenCalledOnce());
  });

  it('서버 재연결 중에도 저장된 녹음을 재제출한다', async () => {
    upload.phase = 'retryable';
    useInterviewStore.getState().setStatus('RECONNECTING');
    render(view());
    fireEvent.click(screen.getByRole('button', { name: '다시 제출' }));
    await waitFor(() => expect(upload.resubmit).toHaveBeenCalledOnce());
  });

  it('다시 녹음은 보관한 파일을 버리고 선택한 마이크로 즉시 녹음을 시작한다', async () => {
    upload.phase = 'retryable';
    render(view());
    fireEvent.click(screen.getByRole('button', { name: '다시 녹음' }));
    await waitFor(() => expect(recorder.start).toHaveBeenCalledWith('selected-mic'));
    expect(upload.discardAndRerecord).toHaveBeenCalledOnce();
  });

  it('같은 질문의 이전 답변이 수락되면 진행 중인 재녹음을 정리한다', () => {
    Object.assign(recorder, { status: 'recording', isRecording: true });
    render(view());
    recorder.cancel.mockClear();
    act(() =>
      useInterviewStore
        .getState()
        .setAnswerAccepted({ sessionId: 'session-answer', questionCode: 'S_001', sequence: 1 }),
    );
    expect(recorder.cancel).toHaveBeenCalledOnce();
  });

  it('질문 재생이 끝날 때까지 답변 녹음을 시작하지 않는다', () => {
    playback.isPlaying = true;
    const { rerender } = render(view());
    expect(screen.getByRole('button', { name: '답변하기' })).toBeDisabled();
    playback.isPlaying = false;
    rerender(view());
    expect(screen.getByRole('button', { name: '답변하기' })).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: '답변하기' }));
    expect(recorder.start).toHaveBeenCalledOnce();
  });
});

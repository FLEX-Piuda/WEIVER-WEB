import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useAnswerAudioUpload } from '@/hooks/use-answer-audio-upload';
import { useAudioRecorder, type AudioRecordingResult } from '@/hooks/use-audio-recorder';
import { useInterviewCompletion } from '@/hooks/use-interview-completion';
import type { InterviewDeviceChecks } from '@/hooks/use-interview-device-checks';
import { useInterviewDeviceRecovery } from '@/hooks/use-interview-device-recovery';
import { useInterviewQuestionAudio } from '@/hooks/use-interview-question-audio';
import { useInterviewWebSocket } from '@/hooks/use-interview-websocket';
import { getAccessToken } from '@/lib/auth-token';
import { reportInterviewError } from '@/lib/interview-api';
import { selectCurrentQuestionKey, useInterviewStore } from '@/store/interview-store';
import { toast } from '@/store/toast-store';

import { ErrorReportDialog } from './error-report-dialog';
import { interviewRound } from './interview-copy';
import { InterviewScreen } from './interview-screen';

function DeviceAlert({
  name,
  state,
  detail,
  onRetry,
}: {
  name: string;
  state: 'connected' | 'reconnecting' | 'failed';
  detail: string | null;
  onRetry: () => void;
}) {
  if (state === 'connected') return null;
  return (
    <div
      role="alert"
      className="text-body2 border-border-light bg-bg-secondary flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
    >
      <div>
        <p>
          {state === 'reconnecting'
            ? `${name} 연결이 끊겨 재연결을 시도하고 있어요.`
            : `${name}에 다시 연결하지 못했어요.`}
        </p>
        {state === 'failed' && detail ? <p className="text-text-tertiary mt-1">{detail}</p> : null}
      </div>
      {state === 'failed' ? (
        <Button type="button" variant="outline" size="xs" onClick={onRetry}>
          {name} 다시 연결
        </Button>
      ) : null}
    </div>
  );
}

/** 준비 가이드와 같은 장비 소유자를 사용해 시작/미리보기 전환 때 스트림을 해제하지 않는다. */
export function InterviewSession({
  companyName,
  positionName,
  devices,
  onComplete,
  onExit,
}: {
  companyName: string;
  positionName: string;
  devices: InterviewDeviceChecks;
  onComplete: () => void;
  onExit: () => void;
}) {
  const state = useInterviewStore();
  const questionKey = useInterviewStore(selectCurrentQuestionKey);
  const socket = useInterviewWebSocket();
  const connect = socket.connect;
  const upload = useAnswerAudioUpload({
    finishInterview: socket.finishInterview,
    disconnect: socket.disconnect,
  });
  const [recordingMessage, setRecordingMessage] = useState('');
  const [reportPending, setReportPending] = useState(false);
  const completion = useInterviewCompletion(onComplete);
  const finish = state.status === 'FINISHED';
  const failed = state.status === 'ERROR';
  const activeDevices = !finish && !failed;
  const questionAccepted = Boolean(questionKey && state.answerAcceptedKey === questionKey);
  const waiting = upload.phase === 'waiting' || questionAccepted;
  const answerAvailable = Boolean(
    questionKey &&
    !waiting &&
    !finish &&
    !failed &&
    (state.status === 'QUESTION' || state.status === 'RECONNECTING'),
  );
  const camera = useInterviewDeviceRecovery(devices.camera, devices.requestCamera, activeDevices);
  const microphone = useInterviewDeviceRecovery(
    devices.microphone,
    devices.requestMicrophone,
    activeDevices,
  );
  const questionAudio = useInterviewQuestionAudio(
    questionKey,
    state.currentQuestion,
    state.currentAudioUrl,
    !finish && !failed && !waiting,
    state.currentAudioStatus,
  );

  const recorder = useAudioRecorder({
    onAutoStop: (result) => void submitRecording(result),
    onInterrupted: () => {
      setRecordingMessage(
        '마이크 연결이 끊겨 녹음이 중단됐어요. 연결 후 같은 질문에 다시 답변해 주세요.',
      );
      void devices.requestMicrophone();
    },
  });
  const cancelRecording = recorder.cancel;
  const busy =
    upload.phase === 'uploading' ||
    recorder.status === 'starting' ||
    recorder.status === 'stopping';

  useEffect(() => {
    const token = getAccessToken();
    if (token) connect(token);
    else useInterviewStore.getState().setError('로그인이 만료되었어요. 다시 로그인해 주세요.');
  }, [connect]);

  // 미리보기 표시 변경은 이 경로를 타지 않는다. 질문 변경·세션 종료 때만 녹음을 정리한다.
  useEffect(() => {
    cancelRecording();
    setRecordingMessage('');
  }, [questionKey, finish, failed, cancelRecording]);

  useEffect(() => {
    if (questionAccepted && recorder.status !== 'idle') cancelRecording();
  }, [questionAccepted, recorder.status, cancelRecording]);

  const releaseDevices = devices.releaseDevices;
  useEffect(() => {
    if (finish || failed) releaseDevices();
  }, [finish, failed, releaseDevices]);

  const previousDeviceStates = useRef({ camera: 'connected', microphone: 'connected' });
  useEffect(() => {
    for (const [kind, name, status] of [
      ['camera', '카메라', camera.state],
      ['microphone', '마이크', microphone.state],
    ] as const) {
      if (
        activeDevices &&
        status === 'connected' &&
        previousDeviceStates.current[kind] !== 'connected'
      ) {
        toast.add({ type: 'success', title: `${name}가 다시 연결되었어요.` });
      }
      previousDeviceStates.current[kind] = status;
    }
  }, [activeDevices, camera.state, microphone.state]);

  useEffect(() => {
    if (
      devices.microphone.status !== 'ready' &&
      (recorder.status === 'starting' || recorder.isRecording)
    )
      cancelRecording();
  }, [cancelRecording, devices.microphone.status, recorder.status, recorder.isRecording]);

  async function submitRecording(result: AudioRecordingResult) {
    if (result.durationMs < 1000 || result.blob.size === 0) {
      setRecordingMessage('답변이 너무 짧아요. 1초 이상 다시 녹음해 주세요.');
      return;
    }
    if ((await upload.submit(result.blob, result.mimeType)) === 'rerecord-required')
      cancelRecording();
  }

  async function startRecording() {
    if (!answerAvailable || questionAudio.isPlaying || devices.microphone.status !== 'ready')
      return;
    questionAudio.stop();
    setRecordingMessage('');
    upload.clearMessage();
    if ((await recorder.start(devices.microphone.deviceId)) === 'failed') {
      setRecordingMessage(
        '녹음을 시작하지 못했어요. 마이크 권한과 연결을 확인한 뒤 다시 시도해 주세요.',
      );
    }
  }

  async function stopRecording() {
    const key = selectCurrentQuestionKey(useInterviewStore.getState());
    const result = await recorder.stop();
    if (result && key === selectCurrentQuestionKey(useInterviewStore.getState()))
      await submitRecording(result);
  }

  async function resubmitRecording() {
    if ((await upload.resubmit()) === 'rerecord-required') cancelRecording();
  }

  async function rerecord() {
    upload.discardAndRerecord();
    cancelRecording();
    await startRecording();
  }

  const sendReport = useCallback(async (content: string, signal: AbortSignal) => {
    const id = useInterviewStore.getState().interviewSessionId;
    if (!id) throw new Error('No active interview session');
    await reportInterviewError(id, content, signal);
    if (!signal.aborted) toast.add({ type: 'success', title: '오류가 접수되었어요.' });
  }, []);

  const answerStatus = recorder.isRecording
    ? '답변 중'
    : upload.phase === 'uploading'
      ? '답변 전송 중'
      : waiting
        ? '다음 질문 준비 중'
        : questionAudio.isPlaying
          ? '질문을 읽고 있어요'
          : state.status === 'RECONNECTING'
            ? '면접 재연결 중'
            : state.currentQuestion
              ? '답변 대기 중'
              : '질문 준비 중';
  const hasAlerts =
    camera.state !== 'connected' ||
    microphone.state !== 'connected' ||
    state.status === 'RECONNECTING' ||
    failed ||
    Boolean(completion.error);
  const showAlerts = hasAlerts || (finish && reportPending);

  return (
    <InterviewScreen
      companyName={companyName}
      positionName={positionName}
      round={interviewRound(state.currentQuestionCode)}
      started={state.currentSequence !== null}
      finished={finish}
      question={state.currentQuestion}
      sequence={state.currentSequence}
      answerStatus={answerStatus}
      elapsedSeconds={recorder.elapsedSeconds}
      cameraStream={devices.camera.stream}
      cameraMessage={camera.state === 'failed' ? '카메라 연결을 확인해 주세요.' : undefined}
      errorAction={
        <>
          <ErrorReportDialog
            available={Boolean(state.interviewSessionId)}
            onSubmit={sendReport}
            showTrigger={!finish}
            onPendingChange={setReportPending}
          />
          {finish ? (
            <Button
              type="button"
              isLoading={completion.pending}
              disabled={reportPending}
              onClick={() => void completion.complete()}
            >
              면접 완료
            </Button>
          ) : null}
        </>
      }
      alerts={
        showAlerts ? (
          <>
            {finish && reportPending ? (
              <p role="status" className="text-body2">
                오류 신고가 처리되고 있어요. 처리 후 면접을 완료할 수 있어요.
              </p>
            ) : null}
            <DeviceAlert
              name="카메라"
              state={camera.state}
              detail={devices.camera.error}
              onRetry={camera.retry}
            />
            <DeviceAlert
              name="마이크"
              state={microphone.state}
              detail={devices.microphone.error}
              onRetry={microphone.retry}
            />
            {state.status === 'RECONNECTING' ? (
              <p role="alert" className="text-body2">
                면접 서버 연결이 끊겨 재연결을 시도하고 있어요.
              </p>
            ) : null}
            {failed ? (
              <div
                role="alert"
                className="text-body2 text-error flex flex-wrap items-center justify-between gap-3"
              >
                <p>{state.errorMessage}</p>
                <Button type="button" variant="outline" onClick={onExit}>
                  공고로 돌아가기
                </Button>
              </div>
            ) : null}
            {completion.error ? (
              <p role="alert" className="text-body2 text-error">
                {completion.error}
              </p>
            ) : null}
          </>
        ) : undefined
      }
      actions={
        <>
          {recordingMessage || upload.message ? (
            <p role="alert" className="text-error">
              {upload.message || recordingMessage}
            </p>
          ) : null}
          {upload.phase === 'retryable' ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={
                  !answerAvailable ||
                  questionAudio.isPlaying ||
                  devices.microphone.status !== 'ready'
                }
                onClick={() => void rerecord()}
              >
                다시 녹음
              </Button>
              <Button
                type="button"
                disabled={!answerAvailable}
                onClick={() => void resubmitRecording()}
              >
                다시 제출
              </Button>
            </>
          ) : (
            <>
              {!recorder.isRecording && state.currentQuestion && !waiting ? (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={!answerAvailable || busy || questionAudio.isPlaying}
                  onClick={questionAudio.play}
                >
                  {questionAudio.isBlocked ? '질문 음성 재생' : '질문 다시 듣기'}
                </Button>
              ) : null}
              <Button
                type="button"
                disabled={
                  !answerAvailable ||
                  busy ||
                  (!recorder.isRecording &&
                    (devices.microphone.status !== 'ready' || questionAudio.isPlaying))
                }
                isLoading={busy}
                onClick={() => void (recorder.isRecording ? stopRecording() : startRecording())}
              >
                {recorder.isRecording ? '답변 완료' : '답변하기'}
              </Button>
            </>
          )}
        </>
      }
    />
  );
}

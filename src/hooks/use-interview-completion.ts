import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import { ApiError } from '@/lib/api-client';
import { reissueAccessToken } from '@/lib/auth-api';
import { LOGIN_PATH } from '@/lib/auth-paths';
import { getInterviewRemaining, requestInterviewAnalysis } from '@/lib/interview-api';
import { requestWithDeadline } from '@/lib/request-with-deadline';
import { useInterviewStore } from '@/store/interview-store';

export function useInterviewCompletion(onComplete: () => void) {
  const navigate = useNavigate();
  const sessionId = useInterviewStore((state) => state.interviewSessionId);
  const [result, setResult] = useState({ sessionId: '', pending: false, error: '' });
  const active = useRef<{ sessionId: string; controller: AbortController } | null>(null);
  const mounted = useRef(true);
  const completeCallback = useRef(onComplete);
  useEffect(() => {
    completeCallback.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      active.current?.controller.abort();
    };
  }, []);

  async function complete() {
    const state = useInterviewStore.getState();
    const id = state.interviewSessionId;
    if (!id || state.status !== 'FINISHED' || active.current?.sessionId === id) return;
    active.current?.controller.abort();
    const request = { sessionId: id, controller: new AbortController() };
    active.current = request;
    const current = () =>
      mounted.current &&
      active.current === request &&
      useInterviewStore.getState().interviewSessionId === id &&
      useInterviewStore.getState().status === 'FINISHED';
    setResult({ sessionId: id, pending: true, error: '' });
    let accepted = false;
    try {
      await requestWithDeadline(
        (signal) => requestInterviewAnalysis(id, signal),
        request.controller,
      );
      accepted = true;
    } catch (error) {
      if (!current()) return;
      if (error instanceof ApiError && error.apiStatus === 'INTERVIEW_ANALYSIS_ALREADY_REQUESTED') {
        accepted = true;
        // 이미 접수된 결과는 성공이다. 잔여 횟수 갱신 실패로 완료를 다시 막지 않는다.
        await requestWithDeadline(
          (signal) => getInterviewRemaining(signal),
          request.controller,
        ).catch(() => {});
      } else if (error instanceof ApiError && error.status === 401) {
        try {
          await requestWithDeadline(() => reissueAccessToken(), request.controller);
          if (current())
            setResult({
              sessionId: id,
              pending: false,
              error: '로그인을 갱신했어요. 면접 완료를 다시 눌러 주세요.',
            });
        } catch (refreshError) {
          if (!current()) return;
          if (
            refreshError instanceof ApiError &&
            (refreshError.status === 401 || refreshError.status === 403)
          ) {
            navigate(LOGIN_PATH, { replace: true });
          } else {
            setResult({
              sessionId: id,
              pending: false,
              error: '로그인을 갱신하지 못했어요. 연결을 확인한 뒤 면접 완료를 다시 눌러 주세요.',
            });
          }
        }
      } else {
        setResult({
          sessionId: id,
          pending: false,
          error:
            error instanceof ApiError && error.apiStatus === 'INTERVIEW_NOT_FINISHED'
              ? '종료된 면접 세션을 확인하지 못했어요. 공고에서 다시 확인해 주세요.'
              : '면접 완료 요청에 실패했어요. 다시 시도해 주세요.',
        });
      }
    } finally {
      if (accepted && current()) {
        useInterviewStore.getState().reset();
        completeCallback.current();
      }
      if (active.current === request) {
        active.current = null;
        if (mounted.current) setResult((value) => ({ ...value, pending: false }));
      }
    }
  }

  return {
    complete,
    pending: result.sessionId === sessionId && result.pending,
    error: result.sessionId === sessionId ? result.error : '',
  };
}

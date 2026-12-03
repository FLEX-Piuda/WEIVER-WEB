import { useCallback, useEffect, useRef, useState } from 'react';

import type { InterviewDeviceState } from './use-interview-device-checks';

const RETRY_DELAYS = [1000, 2000, 4000];

/** 장비별로 한 개의 재연결 흐름만 유지한다. 미리보기 표시 여부와 무관하다. */
export function useInterviewDeviceRecovery(
  device: InterviewDeviceState,
  request: (deviceId?: string) => Promise<void>,
  enabled: boolean,
) {
  const attempts = useRef(0);
  const [exhausted, setExhausted] = useState(false);
  const [retryGeneration, setRetryGeneration] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    if (device.status === 'ready') {
      attempts.current = 0;
      setExhausted(false);
      return;
    }
    if (device.status === 'requesting') return;
    if (attempts.current >= RETRY_DELAYS.length) {
      setExhausted(true);
      return;
    }
    const timer = setTimeout(() => {
      attempts.current += 1;
      // 분리된 장비의 ID에 고정되지 않도록 현재 기본 입력 장비로 복구한다.
      void request();
    }, RETRY_DELAYS[attempts.current]);
    return () => clearTimeout(timer);
  }, [device, enabled, request, retryGeneration]);

  const retry = useCallback(() => {
    attempts.current = 0;
    setExhausted(false);
    setRetryGeneration((value) => value + 1);
  }, []);

  return {
    state:
      !enabled || device.status === 'ready' ? 'connected' : exhausted ? 'failed' : 'reconnecting',
    retry,
  } as const;
}

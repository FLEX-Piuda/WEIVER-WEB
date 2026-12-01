import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useInterviewDeviceRecovery } from '../use-interview-device-recovery';
import type { InterviewDeviceState } from '../use-interview-device-checks';

const error: InterviewDeviceState = {
  status: 'error',
  stream: null,
  deviceId: 'removed-device',
  devices: [],
  error: '연결이 끊겼어요.',
};

afterEach(() => vi.useRealTimers());

describe('면접 장비 재연결', () => {
  it('실제 재연결을 세 번 시도한 후 중단하고 수동 재시도를 허용한다', async () => {
    vi.useFakeTimers();
    const request = vi.fn(async () => {});
    const { result, rerender } = renderHook(
      ({ device }) => useInterviewDeviceRecovery(device, request, true),
      { initialProps: { device: error } },
    );
    for (const delay of [1000, 2000, 4000]) {
      await act(() => vi.advanceTimersByTimeAsync(delay));
      rerender({ device: { ...error } });
    }
    expect(request).toHaveBeenCalledTimes(3);
    expect(request).toHaveBeenCalledWith();
    expect(result.current.state).toBe('failed');
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(request).toHaveBeenCalledTimes(3);
    act(() => result.current.retry());
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(request).toHaveBeenCalledTimes(4);
  });

  it('장비가 복구되면 경고와 예약된 재시도를 해제하며 종료 후 재연결하지 않는다', async () => {
    vi.useFakeTimers();
    const request = vi.fn(async () => {});
    const { result, rerender } = renderHook(
      ({ device, enabled }) => useInterviewDeviceRecovery(device, request, enabled),
      { initialProps: { device: error, enabled: true } },
    );
    expect(result.current.state).toBe('reconnecting');
    rerender({ device: { ...error, status: 'ready', error: null }, enabled: true });
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(request).not.toHaveBeenCalled();
    expect(result.current.state).toBe('connected');
    rerender({ device: error, enabled: false });
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(request).not.toHaveBeenCalled();
  });

  it('언마운트 시 다음 재시도를 취소한다', async () => {
    vi.useFakeTimers();
    const request = vi.fn(async () => {});
    const { unmount } = renderHook(() => useInterviewDeviceRecovery(error, request, true));
    unmount();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(request).not.toHaveBeenCalled();
  });
});

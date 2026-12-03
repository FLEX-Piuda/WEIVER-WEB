import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useInterviewQuestionAudio } from '../use-interview-question-audio';

class FakeAudio {
  currentTime = 0;
  static instances: FakeAudio[] = [];
  src = '';
  oncanplay: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onended: (() => void) | null = null;
  pause = vi.fn();
  load = vi.fn();
  play = vi.fn(() =>
    FakeAudio.blocked
      ? Promise.reject(new DOMException('blocked', 'NotAllowedError'))
      : new Promise<void>(() => {}),
  );
  static blocked = false;
  constructor(src: string) {
    this.src = src;
    FakeAudio.instances.push(this);
  }
}
class FakeSpeech {
  lang = '';
  rate = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}
const speak = vi.fn();
const cancel = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  FakeAudio.instances = [];
  FakeAudio.blocked = false;
  speak.mockReset();
  cancel.mockReset();
  vi.stubGlobal('Audio', FakeAudio);
  vi.stubGlobal('SpeechSynthesisUtterance', FakeSpeech);
  vi.stubGlobal('speechSynthesis', { speak, cancel });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('질문 음성 재생', () => {
  it('정상적으로 진행하는 긴 음원은 시간만으로 중단하지 않는다', async () => {
    const { result } = renderHook(() =>
      useInterviewQuestionAudio('q1', '긴 질문입니다.', '/voice.mp3', true, 'READY'),
    );
    const element = FakeAudio.instances[0];
    act(() => element.oncanplay?.());
    for (let second = 1; second <= 45; second += 1) {
      element.currentTime = second;
      await act(() => vi.advanceTimersByTimeAsync(1000));
    }
    expect(speak).not.toHaveBeenCalled();
    expect(element.pause).not.toHaveBeenCalled();
    expect(result.current.isPlaying).toBe(true);
    act(() => element.onended?.());
    expect(result.current.isPlaying).toBe(false);
  });
  it('canplay 뒤 재생이 멈춰도 대체 음성과 답변 가능 상태로 복구한다', async () => {
    const { result } = renderHook(() =>
      useInterviewQuestionAudio('q1', '질문입니다.', '/voice.mp3', true, 'READY'),
    );
    act(() => FakeAudio.instances[0].oncanplay?.());
    await act(() => vi.advanceTimersByTimeAsync(30_000));
    expect(speak).toHaveBeenCalledOnce();
    await act(() => vi.advanceTimersByTimeAsync(15_000));
    expect(result.current.isPlaying).toBe(false);
    expect(cancel).toHaveBeenCalled();
  });
  it('첫 데이터가 5초 동안 없으면 서버 음원을 정리하고 대체 음성을 한 번 재생한다', async () => {
    const { result } = renderHook(() =>
      useInterviewQuestionAudio('q1', '질문입니다.', '/voice.mp3', true, 'READY'),
    );
    expect(result.current.isPlaying).toBe(true);
    const first = FakeAudio.instances[0];
    await act(() => vi.advanceTimersByTimeAsync(5000));
    expect(first.pause).toHaveBeenCalled();
    expect(first.src).toBe('');
    expect(speak).toHaveBeenCalledOnce();
    act(() => speak.mock.calls[0][0].onend());
    expect(result.current.isPlaying).toBe(false);
  });

  it('자동재생 차단 시 답변은 허용하고 명시적 다시 듣기로 서버 음원을 재생한다', async () => {
    FakeAudio.blocked = true;
    const { result } = renderHook(() =>
      useInterviewQuestionAudio('q1', '질문', '/voice.mp3', true, 'READY'),
    );
    await act(async () => {});
    expect(result.current.isBlocked).toBe(true);
    expect(result.current.isPlaying).toBe(false);
    expect(speak).not.toHaveBeenCalled();
    FakeAudio.blocked = false;
    act(() => result.current.play());
    expect(FakeAudio.instances).toHaveLength(2);
    expect(result.current.isPlaying).toBe(true);
    act(() => FakeAudio.instances[1].onended?.());
    expect(result.current.isPlaying).toBe(false);
  });

  it('질문 교체 후 이전 음원의 지연 이벤트가 현재 질문에 영향을 주지 않는다', async () => {
    const { rerender, result } = renderHook(
      ({ key }) => useInterviewQuestionAudio(key, '질문', '/voice.mp3', true, 'READY'),
      { initialProps: { key: 'q1' } },
    );
    const previousError = FakeAudio.instances[0].onerror;
    rerender({ key: 'q2' });
    act(() => previousError?.());
    expect(speak).not.toHaveBeenCalled();
    expect(result.current.isPlaying).toBe(true);
    act(() => result.current.stop());
    await act(() => vi.advanceTimersByTimeAsync(10_000));
    expect(speak).not.toHaveBeenCalled();
  });
});

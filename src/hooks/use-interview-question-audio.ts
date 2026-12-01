import { useCallback, useEffect, useRef, useState } from 'react';

type PlaybackPhase = 'idle' | 'playing' | 'blocked';

/** 오디오 로드와 재생을 질문 단위로 소유하며, 늦게 도착한 이벤트는 무시한다. */
export function useInterviewQuestionAudio(
  questionKey: string | null,
  question: string | null,
  audioUrl: string | null,
  enabled: boolean,
  audioStatus: 'READY' | 'UNAVAILABLE' | null = null,
) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generation = useRef(0);
  const [playback, setPlayback] = useState<{ key: string | null; phase: PlaybackPhase }>({
    key: null,
    phase: 'idle',
  });

  const dispose = useCallback(() => {
    generation.current += 1;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const element = audio.current;
    audio.current = null;
    if (element) {
      element.onerror = null;
      element.oncanplay = null;
      element.onended = null;
      element.pause();
      element.src = '';
      element.load();
    }
    if (utterance.current) {
      utterance.current.onend = null;
      utterance.current.onerror = null;
      window.speechSynthesis?.cancel();
    }
    utterance.current = null;
  }, []);

  const begin = useCallback(
    (manual: boolean) => {
      dispose();
      const id = generation.current;
      const current = () => generation.current === id;
      const setPhase = (phase: PlaybackPhase) => {
        if (current()) setPlayback({ key: questionKey, phase });
      };
      if (!questionKey || !question || !enabled) {
        setPhase('idle');
        return;
      }
      setPhase('playing');
      const finish = () => {
        if (!current()) return;
        dispose();
        setPlayback({ key: questionKey, phase: 'idle' });
      };
      let fallbackStarted = false;
      const fallback = () => {
        if (!current() || fallbackStarted) return;
        fallbackStarted = true;
        setPhase('playing');
        if (timer.current) clearTimeout(timer.current);
        const element = audio.current;
        audio.current = null;
        if (element) {
          element.onerror = null;
          element.oncanplay = null;
          element.onended = null;
          element.pause();
          element.src = '';
          element.load();
        }
        if (!('speechSynthesis' in window)) {
          finish();
          return;
        }
        const speech = new SpeechSynthesisUtterance(question);
        speech.lang = 'ko-KR';
        speech.rate = 0.9;
        speech.onend = finish;
        speech.onerror = finish;
        utterance.current = speech;
        window.speechSynthesis.cancel();
        // 음성 엔진이 종료 이벤트를 보내지 않아도 답변이 영구적으로 잠기지 않는다.
        timer.current = setTimeout(
          finish,
          Math.min(120_000, Math.max(15_000, question.length * 180)),
        );
        try {
          window.speechSynthesis.speak(speech);
        } catch {
          finish();
        }
      };
      if (audioUrl && audioStatus === 'READY') {
        const element = new Audio(audioUrl);
        let playbackReady = false;
        audio.current = element;
        timer.current = setTimeout(fallback, 5000);
        element.oncanplay = () => {
          if (!current() || playbackReady) return;
          playbackReady = true;
          if (timer.current) clearTimeout(timer.current);
          let lastPosition = element.currentTime;
          let lastProgress = Date.now();
          const checkProgress = () => {
            if (!current() || fallbackStarted) return;
            if (element.currentTime > lastPosition) lastProgress = Date.now();
            lastPosition = element.currentTime;
            if (Date.now() - lastProgress >= 10_000) fallback();
            else timer.current = setTimeout(checkProgress, 5000);
          };
          timer.current = setTimeout(checkProgress, 5000);
        };
        element.onerror = fallback;
        element.onended = finish;
        void element.play().catch((error: unknown) => {
          if (!current() || fallbackStarted) return;
          if (!manual && error instanceof DOMException && error.name === 'NotAllowedError') {
            if (timer.current) clearTimeout(timer.current);
            timer.current = null;
            element.onerror = null;
            element.oncanplay = null;
            element.onended = null;
            element.pause();
            element.src = '';
            element.load();
            audio.current = null;
            setPhase('blocked');
          } else fallback();
        });
      } else fallback();
    },
    [audioStatus, audioUrl, dispose, enabled, question, questionKey],
  );

  const play = useCallback(() => begin(true), [begin]);
  const stop = useCallback(() => {
    dispose();
    setPlayback({ key: questionKey, phase: 'idle' });
  }, [dispose, questionKey]);
  useEffect(() => {
    begin(false);
    return dispose;
  }, [begin, dispose]);

  return {
    play,
    stop,
    isPlaying: Boolean(
      enabled && questionKey && (playback.key !== questionKey || playback.phase === 'playing'),
    ),
    isBlocked: playback.key === questionKey && playback.phase === 'blocked',
  };
}

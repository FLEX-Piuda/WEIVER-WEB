import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minimize2, Video, VideoOff } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { interviewCopy, type InterviewRound } from './interview-copy';
import styles from './interview-screen.module.css';

export interface InterviewScreenProps {
  companyName: string;
  positionName: string;
  round: InterviewRound;
  started: boolean;
  finished: boolean;
  question: string | null;
  sequence: number | null;
  answerStatus: string;
  elapsedSeconds: number;
  cameraStream: MediaStream | null;
  cameraMessage?: string;
  alerts?: ReactNode;
  actions?: ReactNode;
  errorAction: ReactNode;
}

function SelfPreview({ stream, message }: { stream: MediaStream | null; message?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.srcObject = stream;
    return () => {
      element.srcObject = null;
    };
  }, [stream]);

  return (
    <div className={styles.camera}>
      {stream ? (
        // 로컬 미리보기는 음성을 재생하지 않는다.
        <video ref={video} autoPlay muted playsInline aria-label="내 카메라 화면" />
      ) : (
        <div className={styles.cameraPlaceholder}>
          <VideoOff aria-hidden="true" size={24} />
          <p>{message || '카메라 화면을 연결하고 있어요.'}</p>
        </div>
      )}
    </div>
  );
}

export function InterviewScreen({
  companyName,
  positionName,
  round,
  started,
  finished,
  question,
  sequence,
  answerStatus,
  elapsedSeconds,
  cameraStream,
  cameraMessage,
  alerts,
  actions,
  errorAction,
}: InterviewScreenProps) {
  const [showPreview, setShowPreview] = useState(false);
  const openPreview = useRef<HTMLButtonElement>(null);
  const closePreview = useRef<HTMLButtonElement>(null);
  const previewToggled = useRef(false);
  const copy = interviewCopy(round, started, finished);
  const minutes = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const seconds = String(elapsedSeconds % 60).padStart(2, '0');

  useEffect(() => {
    if (!previewToggled.current) return;
    (showPreview ? closePreview : openPreview).current?.focus({ preventScroll: true });
  }, [showPreview]);

  function togglePreview() {
    previewToggled.current = true;
    setShowPreview((value) => !value);
  }

  return (
    <main className={styles.shell} aria-label="AI 모의면접">
      <header className={styles.header}>
        <div className={styles.headerCopy}>
          <p className={styles.metadata}>
            {companyName} {positionName} · {copy.type}
          </p>
          <h1 className="text-h2" aria-live="polite">
            {copy.title}
          </h1>
          <p className={styles.description}>{copy.description}</p>
        </div>
        <div className={styles.headerAction}>{errorAction}</div>
      </header>

      {alerts ? <div className={styles.alerts}>{alerts}</div> : null}

      {!finished ? (
        <div className={styles.content}>
          <div className={styles.previewPosition}>
            <aside
              className={styles.preview}
              data-open={showPreview}
              aria-label="본인 화면 미리보기"
            >
              <Button
                ref={openPreview}
                type="button"
                variant="outline"
                className={styles.previewOpen}
                aria-expanded={showPreview}
                aria-controls="interview-self-preview"
                aria-hidden={showPreview}
                inert={showPreview}
                onClick={togglePreview}
              >
                <Video aria-hidden="true" />내 화면 보기
              </Button>
              <div
                id="interview-self-preview"
                className={styles.previewBody}
                inert={!showPreview}
                aria-hidden={!showPreview}
              >
                <SelfPreview stream={cameraStream} message={cameraMessage} />
                <span className={styles.previewLabel}>내 화면</span>
                <Button
                  ref={closePreview}
                  type="button"
                  variant="outline"
                  size="xs"
                  className={styles.previewClose}
                  aria-expanded={showPreview}
                  aria-controls="interview-self-preview"
                  onClick={togglePreview}
                >
                  <Minimize2 aria-hidden="true" />내 화면 숨기기
                </Button>
              </div>
            </aside>
          </div>

          <section className={styles.questionCard} aria-label="면접 질문">
            <div className={styles.questionHeading}>
              <p className="text-body1">
                {sequence === null ? '질문 준비 중' : `질문 ${String(sequence).padStart(2, '0')}`}
              </p>
              <div className={styles.answerInfo}>
                <span role="status">
                  <span className={styles.statusDot} />
                  {answerStatus}
                </span>
                <time aria-label={`답변 시간 ${minutes}분 ${seconds}초`}>
                  {minutes}:{seconds}
                </time>
              </div>
            </div>
            <div className={styles.question} aria-live="polite">
              <h2 className="text-h2">{question || '잠시만 기다려 주세요.'}</h2>
            </div>
            <div className={styles.questionActions}>{actions}</div>
          </section>
        </div>
      ) : null}
    </main>
  );
}

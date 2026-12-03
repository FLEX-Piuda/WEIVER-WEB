import { useEffect, useRef, useState } from 'react';
import { Dialog } from 'radix-ui';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { requestWithDeadline } from '@/lib/request-with-deadline';

export function ErrorReportDialog({
  onSubmit,
  available,
  showTrigger = true,
  onPendingChange,
}: {
  onSubmit: (content: string, signal: AbortSignal) => Promise<void>;
  available: boolean;
  showTrigger?: boolean;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      controller.current?.abort();
    };
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !content.trim() || content.trim().length > 500 || !available) return;
    lock.current = true;
    setPending(true);
    setError('');
    try {
      const request = new AbortController();
      controller.current = request;
      await requestWithDeadline((signal) => onSubmit(content.trim(), signal), request);
      if (!mounted.current) return;
      setContent('');
      setOpen(false);
    } catch {
      if (mounted.current) {
        setError('오류 내용을 전송하지 못했어요. 다시 시도해 주세요.');
        setOpen(true);
      }
    } finally {
      lock.current = false;
      controller.current = null;
      if (mounted.current) setPending(false);
    }
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
      }}
    >
      {showTrigger ? (
        <Dialog.Trigger asChild>
          <Button
            type="button"
            variant="outline"
            className="text-error border-error h-11.5 min-w-33 rounded-xl bg-transparent shadow-none"
          >
            오류가 있어요
          </Button>
        </Dialog.Trigger>
      ) : null}
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          className="border-border-light bg-bg-primary fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%_-_2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border p-6 shadow-lg"
          aria-busy={pending}
        >
          <Dialog.Title className="text-h3 text-text-primary">오류가 있어요</Dialog.Title>
          <Dialog.Description className="text-body2 text-text-tertiary mt-3">
            면접 중 발생한 문제를 알려주세요.
          </Dialog.Description>
          <form onSubmit={(event) => void submit(event)} className="mt-5 space-y-4">
            <label htmlFor="interview-error-content" className="text-body2">
              오류 내용
            </label>
            <Textarea
              id="interview-error-content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="어떤 문제가 발생했나요?"
              maxLength={500}
              disabled={pending}
              required
              className="min-h-36"
            />
            {!available ? (
              <p role="status" className="text-body2 text-text-tertiary">
                면접이 연결되면 오류를 접수할 수 있어요.
              </p>
            ) : null}
            {error ? (
              <p role="alert" className="text-body2 text-error">
                {error}
              </p>
            ) : null}
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="outline">
                  {pending ? '닫기' : '취소'}
                </Button>
              </Dialog.Close>
              <Button type="submit" disabled={!available || !content.trim()} isLoading={pending}>
                확인
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

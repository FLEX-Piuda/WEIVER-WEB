import { ScrollText } from 'lucide-react';
import { Dialog } from 'radix-ui';

import { Button } from '@/components/ui/button';

export type AnalysisPanelProps = {
  interviewSessionId: string;
  report: { skill_analysis?: unknown; culture_analysis?: unknown };
};

type EvidenceDialogProps = {
  name: string;
  quotes?: readonly { id: string; quote: string }[];
  emptyMessage: string;
};

export function EvidenceDialog({ name, quotes, emptyMessage }: EvidenceDialogProps) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <Button
          type="button"
          variant="secondary"
          aria-label={`${name} AI 스크립트 확인하기`}
          className="bg-bg-tertiary text-text-secondary h-10 w-full rounded-lg"
        >
          <ScrollText aria-hidden="true" />
          AI 스크립트 확인하기
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          className="border-border-light bg-bg-primary fixed top-1/2 left-1/2 z-50 max-h-[80dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border p-5 shadow-lg sm:p-6"
        >
          <Dialog.Title className="text-h3 text-text-primary">{name} 답변 근거</Dialog.Title>
          {quotes?.length ? (
            <ol className="text-body2 text-text-secondary mt-4 list-decimal space-y-3 pl-6">
              {quotes.map(({ id, quote }) => (
                <li key={id}>
                  <blockquote className="wrap-anywhere whitespace-pre-wrap">{quote}</blockquote>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-body2 text-text-secondary mt-4">{emptyMessage}</p>
          )}
          <Dialog.Close asChild>
            <Button type="button" variant="outline" className="mt-6 w-full">
              닫기
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

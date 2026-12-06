import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';

type JobPostingCardProps = {
  companyName: string;
  positionName: string;
  headingAs: 'h2' | 'h3';
  interviewCount: number;
  additionalRows?: { label: string; value: string }[];
  actionLabel: string;
  onAction?: () => void;
};

export function JobPostingCard({
  companyName,
  positionName,
  headingAs: Heading,
  interviewCount,
  additionalRows = [],
  actionLabel,
  onAction,
}: JobPostingCardProps) {
  const rows = [
    ...additionalRows,
    { label: 'AI 모의면접', value: `${interviewCount.toLocaleString('ko-KR')}회 진행` },
  ];

  return (
    <article
      aria-label={`${companyName} ${positionName}`}
      className="flex h-full min-w-0 flex-col gap-4 rounded-xl bg-white p-5 shadow-xs"
    >
      <div className="flex-1 space-y-1 wrap-anywhere">
        <p className="text-body3 text-text-secondary">{companyName}</p>
        <Heading className="text-h4 text-text-primary">{positionName}</Heading>
      </div>
      <dl className="bg-bg-tertiary text-body2 text-text-secondary space-y-2 rounded-lg p-4">
        {rows.map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"
          >
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Button
        type="button"
        className="h-9 w-full gap-1 text-[13px] leading-4"
        aria-label={`${companyName} ${positionName} ${actionLabel}`}
        onClick={onAction}
        disabled={!onAction}
        title={onAction ? undefined : '준비 중'}
      >
        {actionLabel}
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Button>
    </article>
  );
}

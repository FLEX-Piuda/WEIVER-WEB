import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';

import { SectionHeading } from '@/components/common/section-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export type ReportCardData = {
  id: string;
  companyName: string;
  positionName: string;
  interviewCount: number;
};

type ReportsPageProps = {
  state:
    | { status: 'ready'; reports: ReportCardData[] }
    | { status: 'loading' }
    | { status: 'error' };
  onOpenReport: (id: string) => void;
  onRetry?: () => void;
  preview?: boolean;
};

const gridClassName = 'mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

export default function ReportsPage({ state, onOpenReport, onRetry, preview }: ReportsPageProps) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const reports = state.status === 'ready' ? state.reports : [];
  const filtered = reports.filter(
    ({ companyName, positionName }) =>
      companyName.toLowerCase().includes(query) || positionName.toLowerCase().includes(query),
  );
  const emptyMessage = reports.length
    ? '검색 결과가 없어요. 다른 회사명이나 포지션명으로 검색해보세요.'
    : '아직 확인할 역량 리포트가 없어요.';

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-10 sm:px-6 lg:px-15">
      <SectionHeading
        as="h1"
        title="역량 리포트"
        description={
          preview
            ? 'AI 모의면접 결과를 확인해보세요. 현재는 예시 공고를 표시하고 있어요.'
            : 'AI 모의면접 결과를 확인해보세요.'
        }
        className="border-border-light border-b pb-4"
      />
      <div className="relative mt-6 w-full max-w-[480px]">
        <Search
          aria-hidden="true"
          className="text-icon-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
        />
        <Input
          type="search"
          variant="default"
          aria-label="회사명 또는 포지션명으로 검색"
          placeholder="회사명 또는 포지션명으로 검색"
          className="border-border-default bg-white pl-11 shadow-sm"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          disabled={state.status !== 'ready'}
        />
      </div>

      {state.status === 'loading' ? (
        <div role="status" className={gridClassName}>
          <span className="sr-only">역량 리포트를 불러오고 있어요.</span>
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : state.status === 'error' ? (
        <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-3">
          <p className="text-body2 text-text-secondary">역량 리포트를 불러오지 못했어요.</p>
          <Button type="button" variant="outline" disabled={!onRetry} onClick={onRetry}>
            다시 시도
          </Button>
        </div>
      ) : (
        <>
          <p
            role="status"
            className={
              filtered.length
                ? 'sr-only'
                : 'text-body2 text-text-secondary flex min-h-64 items-center justify-center text-center'
            }
          >
            {filtered.length ? `검색 결과 ${filtered.length}개` : emptyMessage}
          </p>
          {filtered.length > 0 && (
            <ul aria-label="공고별 역량 리포트" className={gridClassName}>
              {filtered.map(({ id, companyName, positionName, interviewCount }) => (
                <li
                  key={id}
                  className="flex min-w-0 flex-col gap-4 rounded-xl bg-white p-5 shadow-xs"
                >
                  <div className="flex-1 space-y-1 wrap-anywhere">
                    <p className="text-body3 text-text-secondary">{companyName}</p>
                    <h2 className="text-h4 text-text-primary">{positionName}</h2>
                  </div>
                  <dl className="bg-bg-tertiary text-body2 text-text-secondary flex items-center justify-between gap-2 rounded-lg px-4 py-4">
                    <dt>AI 모의면접</dt>
                    <dd>{interviewCount}회 진행</dd>
                  </dl>
                  <Button
                    type="button"
                    aria-label={`${companyName} ${positionName} 리포트 확인하기`}
                    className="h-9 w-full gap-1 text-[13px] leading-4"
                    onClick={() => onOpenReport(id)}
                  >
                    리포트 확인하기
                    <ArrowRight aria-hidden="true" className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

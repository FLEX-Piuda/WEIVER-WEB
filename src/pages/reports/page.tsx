import { useState } from 'react';
import { Search } from 'lucide-react';

import { JobPostingCard } from '@/components/common/job-posting-card';
import { SectionHeading } from '@/components/common/section-heading';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiResourceState } from '@/hooks/use-api-resource';
import type { PostingReport } from '@/lib/reports-api';

type ReportsPageProps = {
  state: ApiResourceState<PostingReport[]>;
  onOpenReport: (report: PostingReport) => void;
  onRetry: () => void;
};

const gridClassName = 'mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3';

export default function ReportsPage({ state, onOpenReport, onRetry }: ReportsPageProps) {
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const reports = state.status === 'ready' ? state.data : [];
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
        description="AI 모의면접 결과를 확인해보세요."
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
          <Button type="button" variant="outline" onClick={onRetry}>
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
              {filtered.map((report) => (
                <li key={report.postingPublicId} className="min-w-0">
                  <JobPostingCard
                    companyName={report.companyName}
                    positionName={report.positionName}
                    headingAs="h2"
                    rows={[
                      {
                        label: 'AI 모의면접',
                        value: `${report.sessions.length.toLocaleString('ko-KR')}회 진행`,
                      },
                    ]}
                    actionLabel="리포트 확인하기"
                    onAction={() => onOpenReport(report)}
                  />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

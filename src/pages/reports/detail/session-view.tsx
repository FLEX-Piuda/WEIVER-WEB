import type { ReactNode } from 'react';
import { Tabs } from 'radix-ui';

import { getReportStatusMessage } from '@/lib/report-analysis';
import type { ReportSessionDetail } from '@/lib/report-detail-api';

import { ReportAnalysisBody } from './analysis-body';
import { ReportScorePanel, ReportSummary } from './summary';

const tabs = { summary: '요약', skill: '스킬핏', culture: '컬처핏' } as const;
export type ReportTab = keyof typeof tabs;

interface SessionViewProps {
  detail: ReportSessionDetail;
  tab: ReportTab;
  onTabChange: (tab: ReportTab) => void;
  header: ReactNode;
  careers?: ReactNode;
}

export function ReportSessionView({ detail, tab, onTabChange, header, careers }: SessionViewProps) {
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">{header}</div>
      <Tabs.Root value={tab} onValueChange={(value) => onTabChange(value as ReportTab)}>
        <Tabs.List aria-label="리포트 분석" className="border-border-light flex gap-6 border-y">
          {Object.entries(tabs).map(([key, label]) => (
            <Tabs.Trigger
              key={key}
              value={key}
              className="text-body2 text-text-secondary data-[state=active]:text-text-primary data-[state=active]:border-text-primary cursor-pointer border-b-2 border-transparent py-3 font-semibold"
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Tabs.Content key={tab} value={tab} className="min-w-0 space-y-8">
            {detail.report === null ? (
              <p
                role="status"
                className="bg-bg-tertiary text-body2 text-text-secondary rounded-xl p-6"
              >
                {getReportStatusMessage(detail.status)}
              </p>
            ) : tab === 'summary' ? (
              <ReportSummary report={detail.report} />
            ) : (
              <ReportAnalysisBody
                tab={tab}
                interviewSessionId={detail.interviewSessionId}
                report={detail.report}
              />
            )}
            {tab === 'summary' && careers}
          </Tabs.Content>
          <ReportScorePanel report={detail.report} />
        </div>
      </Tabs.Root>
    </>
  );
}

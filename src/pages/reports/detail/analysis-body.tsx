import type { InterviewReport } from '@/lib/report-detail-api';

export type ReportAnalysisPanelProps = {
  interviewSessionId: string;
  report: InterviewReport;
};

type AnalysisBodyProps = ReportAnalysisPanelProps & { tab: 'skill' | 'culture' };

/** #235의 두 본문은 상세 라우트가 조회한 회차와 report를 그대로 받는다. */
export function ReportAnalysisBody({ tab }: AnalysisBodyProps) {
  return (
    <section aria-label={tab === 'skill' ? '스킬핏 분석' : '컬처핏 분석'}>
      <p className="text-body2 text-text-secondary py-4">
        {tab === 'skill' ? '스킬핏' : '컬처핏'} 상세 분석 화면을 준비하고 있어요.
      </p>
    </section>
  );
}

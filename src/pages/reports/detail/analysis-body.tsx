import type { InterviewReport } from '@/lib/report-detail-api';

import { CultureFitPanel } from './culture-fit-panel';
import { SkillFitPanel } from './skill-fit-panel';

export type ReportAnalysisPanelProps = {
  interviewSessionId: string;
  report: InterviewReport;
};

type AnalysisBodyProps = ReportAnalysisPanelProps & { tab: 'skill' | 'culture' };

export function ReportAnalysisBody({ tab, ...panelProps }: AnalysisBodyProps) {
  return tab === 'skill' ? <SkillFitPanel {...panelProps} /> : <CultureFitPanel {...panelProps} />;
}

import type { PostingReport, ReportSessionSummary } from '@/lib/reports-api';

function session(
  interviewSessionId: string,
  startedAt: string,
  status = 'REPORT_COMPLETED',
): ReportSessionSummary {
  return { interviewSessionId, startedAt, status };
}

export const sampleReports: PostingReport[] = [
  {
    postingPublicId: 'kakaopay',
    companyName: '카카오페이',
    positionName: 'AI 서비스 기획',
    sessions: [
      session('kakaopay-2', '2026-12-06T10:00:00', 'FINISHED'),
      session('kakaopay-1', '2026-12-04T14:15:00'),
    ],
  },
  {
    postingPublicId: 'naver',
    companyName: '네이버',
    positionName: 'Frontend Engineer',
    sessions: [session('naver-1', '2026-12-05T09:30:00')],
  },
  {
    postingPublicId: 'toss',
    companyName: '토스',
    positionName: 'Product Designer',
    sessions: [
      session('toss-3', '2026-12-06T11:00:00'),
      session('toss-2', '2026-12-05T11:00:00'),
      session('toss-1', '2026-12-04T11:00:00'),
    ],
  },
];

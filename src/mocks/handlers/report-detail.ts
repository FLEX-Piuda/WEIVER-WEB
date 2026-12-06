import { http, HttpResponse } from 'msw';

import type { InterviewReport } from '@/lib/report-detail-api';

import {
  legacyReportAnalysis,
  reportAnalysisA,
  reportAnalysisB,
} from '../fixtures/report-analysis';
import { dataEngineerSessionIds, reportPostingFixtures } from '../fixtures/report-postings';

const dataEngineerReports: Record<string, InterviewReport> = {
  [dataEngineerSessionIds.latest]: reportAnalysisB,
  [dataEngineerSessionIds.previous]: reportAnalysisA,
};

const ok = (data: unknown) => HttpResponse.json({ status: 'OK', code: 200, data, message: 'OK' });
const notFound = () => HttpResponse.json({ message: '찾을 수 없어요.' }, { status: 404 });
const unauthorized = () => HttpResponse.json({ message: '로그인이 필요해요.' }, { status: 401 });
const isMember = () => sessionStorage.getItem('weiver.auth.role') === 'APPLICANT';

export const reportDetailHandlers = [
  http.get('*/api/interviews/:sessionId', ({ params }) => {
    if (!isMember()) return unauthorized();
    for (const { posting, sessions } of reportPostingFixtures) {
      const session = sessions.find((item) => item.interview_session_id === params.sessionId);
      if (session) {
        return ok({
          ...session,
          posting_public_id: posting.postingPublicId,
          report:
            session.status === 'REPORT_COMPLETED'
              ? (dataEngineerReports[session.interview_session_id] ?? legacyReportAnalysis)
              : null,
        });
      }
    }
    return notFound();
  }),
  http.get('*/api/job-postings/:postingId', ({ params }) => {
    if (!isMember()) return unauthorized();
    const entry = reportPostingFixtures.find(
      ({ posting }) => posting.postingPublicId === params.postingId,
    );
    return entry ? ok(entry.posting) : notFound();
  }),
  http.get('*/api/job-postings/:postingId/resume', ({ params }) => {
    if (!isMember()) return unauthorized();
    const entry = reportPostingFixtures.find(
      ({ posting }) => posting.postingPublicId === params.postingId,
    );
    if (!entry) return notFound();
    return ok({
      postingPublicId: entry.posting.postingPublicId,
      resumeType: 'APPLICATION',
      workExperiences:
        entry === reportPostingFixtures[0]
          ? [
              {
                experienceId: 1,
                companyName: '느티스튜디오',
                position: '서비스 개발',
                startDate: '2024-02-01',
                endDate: null,
                employmentStatus: 'EMPLOYED',
                duties: '지원서 작성 화면의 사용성을 개선했습니다.',
              },
            ]
          : [],
    });
  }),
];

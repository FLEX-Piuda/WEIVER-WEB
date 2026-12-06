import { http, HttpResponse } from 'msw';

import { reportPostingFixtures } from '../fixtures/report-postings';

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
              ? {
                  skill_analysis: {
                    overall_score: 77,
                    criteria_summary: {
                      technical_accuracy: {
                        assessment_status: 'scored',
                        score: 4,
                        rationale: '두 가지 접근법의 응답 시간을 측정하고 결과를 비교했습니다.',
                      },
                      learning: {
                        assessment_status: 'scored',
                        score: 4,
                        rationale:
                          '첫 구현의 한계를 짚고 다음 실험에서 확인할 변수를 제안했습니다.',
                      },
                      consistency: {
                        assessment_status: 'scored',
                        score: 3,
                        rationale: '처음 제시한 성능 지표를 사례 전반에 일관되게 적용했습니다.',
                      },
                      problem_solving: {
                        assessment_status: 'scored',
                        score: 4,
                        rationale: '느린 요청을 분리해 병목 구간부터 개선했습니다.',
                      },
                      logic: {
                        assessment_status: 'scored',
                        score: 4,
                        rationale: '가설과 측정 결과를 구분해 변경 이유를 설명했습니다.',
                      },
                      collaboration: {
                        assessment_status: 'scored',
                        score: 3,
                        rationale: '팀원과 성공 기준을 먼저 합의한 경험을 설명했습니다.',
                      },
                      adaptability: {
                        assessment_status: 'not_observed',
                        score: null,
                        rationale: '계획이 바뀐 상황에 대한 답변이 없어 평가하기 어려워요.',
                      },
                    },
                  },
                  culture_analysis: { culture_axis: { x_axis: -0.2, y_axis: 0.1 } },
                }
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

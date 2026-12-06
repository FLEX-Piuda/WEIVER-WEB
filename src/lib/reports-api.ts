import { apiRequest } from './api-client';

export type ReportSessionSummary = {
  interviewSessionId: string;
  startedAt: string;
  status: string;
};

type PostingSummary = {
  postingPublicId: string;
  companyName: string;
  positionName: string;
};

export type PostingReport = PostingSummary & { sessions: ReportSessionSummary[] };

type InterviewSummaryResponse = {
  interview_session_id: string;
  started_at: string;
  status: string;
};

export async function loadPostingInterviews(
  postingPublicId: string,
  signal?: AbortSignal,
): Promise<ReportSessionSummary[]> {
  const { data } = await apiRequest<{ data: InterviewSummaryResponse[] }>(
    `/api/job-postings/${encodeURIComponent(postingPublicId)}/interviews`,
    { signal },
  );
  // 동률 처리까지 포함한 서버의 최근순과 시간대 없는 시작 시각 원문을 보존한다.
  return data.map(({ interview_session_id, started_at, status }) => ({
    interviewSessionId: interview_session_id,
    startedAt: started_at,
    status,
  }));
}

export async function loadPostingReports(signal?: AbortSignal): Promise<PostingReport[]> {
  const { data: postings } = await apiRequest<{ data: PostingSummary[] }>('/api/job-postings', {
    signal,
  });
  const reports = await Promise.all(
    postings.map(async ({ postingPublicId, companyName, positionName }) => ({
      postingPublicId,
      companyName,
      positionName,
      sessions: await loadPostingInterviews(postingPublicId, signal),
    })),
  );
  return reports.filter(({ sessions }) => sessions.length > 0);
}

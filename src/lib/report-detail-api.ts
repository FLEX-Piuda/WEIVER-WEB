import { z } from 'zod';

import { ApiError, apiRequest } from './api-client';
import { getApplicantsAll } from './onboarding-api';

const optionalText = z.string().trim().min(1).nullable().catch(null);
const interviewReport = z.object({
  skill_analysis: z.unknown().optional(),
  culture_analysis: z.unknown().optional(),
});

export type InterviewReport = z.infer<typeof interviewReport>;

export interface ReportSessionDetail {
  interviewSessionId: string;
  postingPublicId: string | null;
  startedAt: string;
  status: string;
  report: InterviewReport | null;
}

const detailResponse = z.object({
  interview_session_id: z.guid(),
  posting_public_id: optionalText,
  started_at: z.string(),
  status: z.string(),
  report: interviewReport.nullish(),
});

const career = z.object({
  experienceId: z.int(),
  companyName: optionalText,
  position: optionalText,
  startDate: optionalText,
  endDate: optionalText,
  duties: optionalText,
  employmentStatus: optionalText,
});
export type ReportCareer = z.infer<typeof career>;

const applicationResume = z.object({
  postingPublicId: z.string(),
  resumeType: z.literal('APPLICATION'),
  workExperiences: z.array(career),
});

const profile = z.object({
  name: optionalText,
  email: optionalText,
  phoneNumber: optionalText,
  photoUrl: optionalText,
});
export type ReportProfile = z.infer<typeof profile>;

export async function loadReportDetail(
  id: string,
  signal?: AbortSignal,
): Promise<ReportSessionDetail> {
  const sessionId = id.toLowerCase();
  if (!z.guid().safeParse(sessionId).success) throw new ApiError('리포트를 찾을 수 없어요.', 404);

  const { data } = await apiRequest<{ data: unknown }>(`/api/interviews/${sessionId}`, { signal });
  const parsed = detailResponse.safeParse(data);
  if (!parsed.success || parsed.data.interview_session_id.toLowerCase() !== sessionId) {
    throw new ApiError('리포트를 찾을 수 없어요.', 404);
  }

  return {
    interviewSessionId: sessionId,
    postingPublicId: parsed.data.posting_public_id,
    startedAt: parsed.data.started_at,
    status: parsed.data.status,
    report: parsed.data.report ?? null,
  };
}

const postingSummary = z.object({
  postingPublicId: z.string(),
  companyName: z.string(),
  positionName: z.string(),
});

export async function loadReportPosting(id: string, signal?: AbortSignal) {
  const { data } = await apiRequest<{ data: unknown }>(
    `/api/job-postings/${encodeURIComponent(id)}`,
    { signal },
  );
  const parsed = postingSummary.safeParse(data);
  if (!parsed.success || parsed.data.postingPublicId !== id) {
    throw new ApiError('공고를 찾을 수 없어요.', 404);
  }
  return { companyName: parsed.data.companyName, positionName: parsed.data.positionName };
}

export async function loadReportCareers(
  id: string,
  signal?: AbortSignal,
): Promise<ReportCareer[] | null> {
  try {
    const { data } = await apiRequest<{ data: unknown }>(
      `/api/job-postings/${encodeURIComponent(id)}/resume`,
      { signal },
    );
    const parsed = applicationResume.safeParse(data);
    return parsed.success && parsed.data.postingPublicId === id
      ? parsed.data.workExperiences
      : null;
  } catch (error) {
    if (
      error instanceof ApiError &&
      !error.isReissueFailure &&
      error.status === 404 &&
      error.apiStatus === 'RESUME_NOT_FOUND'
    )
      return null;
    throw error;
  }
}

export async function loadReportProfile(signal?: AbortSignal): Promise<ReportProfile | null> {
  const { data } = await getApplicantsAll(signal);
  const parsed = profile.safeParse(data?.ApplicantDTO);
  return parsed.success ? parsed.data : null;
}

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError, apiRequest } from '../api-client';
import {
  loadReportCareers,
  loadReportDetail,
  loadReportPosting,
  loadReportProfile,
} from '../report-detail-api';

vi.mock('../api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api-client')>()),
  apiRequest: vi.fn(),
}));

const sessionId = '23400000-0000-4000-8000-00000000000a';
const postingId = 'posting-a';
const session = {
  interview_session_id: sessionId,
  posting_public_id: postingId,
  status: 'REPORT_COMPLETED',
  started_at: '2026-12-06T09:00:00',
  report: { skill_analysis: {}, culture_analysis: {} },
};
const signal = new AbortController().signal;
const request = vi.mocked(apiRequest);

beforeEach(() => request.mockReset());

describe('선택 회차 조회', () => {
  it('URL에서 확인한 세션의 분석과 서버 시각을 그대로 읽는다', async () => {
    request.mockResolvedValue({ data: session });
    await expect(loadReportDetail(sessionId.toUpperCase(), signal)).resolves.toEqual({
      interviewSessionId: sessionId,
      postingPublicId: postingId,
      status: session.status,
      startedAt: session.started_at,
      report: session.report,
    });
    expect(request).toHaveBeenCalledWith(`/api/interviews/${sessionId}`, { signal });
  });

  it('공고 연결 전 세션과 미생성 리포트를 받을 수 있다', async () => {
    request.mockResolvedValue({ data: { ...session, posting_public_id: null, report: null } });
    await expect(loadReportDetail(sessionId)).resolves.toMatchObject({
      postingPublicId: null,
      report: null,
    });
  });

  it('유효하지 않은 주소에서는 HTTP 호출을 생략한다', async () => {
    await expect(loadReportDetail('a/b')).rejects.toMatchObject({ status: 404 });
    expect(request).not.toHaveBeenCalled();
  });

  it('응답 세션이 일치하지 않으면 상세를 공개하지 않는다', async () => {
    request.mockResolvedValue({ data: { ...session, interview_session_id: 'other-session' } });
    await expect(loadReportDetail(sessionId)).rejects.toMatchObject({ status: 404 });
  });

  it('공고 응답이 요청한 대상을 가리킬 때만 회사와 포지션을 반환한다', async () => {
    const posting = {
      postingPublicId: postingId,
      companyName: '가상 회사',
      positionName: '개발자',
    };
    request.mockResolvedValue({ data: posting });
    await expect(loadReportPosting(postingId, signal)).resolves.toEqual({
      companyName: posting.companyName,
      positionName: posting.positionName,
    });
    expect(request).toHaveBeenCalledWith('/api/job-postings/posting-a', { signal });
    await expect(loadReportPosting('posting-b')).rejects.toMatchObject({ status: 404 });
  });
});

describe('공고별 지원서와 현재 프로필', () => {
  const resume = { resumeType: 'APPLICATION', postingPublicId: postingId };

  it('서버 순서를 유지하고 지원서 경력의 값과 미제공 필드만 반환한다', async () => {
    const row = {
      experienceId: 7,
      companyName: '지원서 회사',
      position: '개발자',
      startDate: '2025-02-01',
      endDate: null,
      duties: '기능 개발',
      employmentStatus: 'EMPLOYED',
    };
    request.mockResolvedValue({ data: { ...resume, workExperiences: [row, { experienceId: 2 }] } });
    const careers = await loadReportCareers(postingId, signal);
    expect(request).toHaveBeenCalledWith('/api/job-postings/posting-a/resume', { signal });
    expect(careers).toEqual([
      row,
      {
        experienceId: 2,
        companyName: null,
        position: null,
        startDate: null,
        endDate: null,
        duties: null,
        employmentStatus: null,
      },
    ]);
  });

  it('빈 경력과 미제공·다른 공고·MASTER 자료를 구별한다', async () => {
    request.mockResolvedValueOnce({ data: { ...resume, workExperiences: [] } });
    await expect(loadReportCareers(postingId)).resolves.toEqual([]);
    for (const data of [
      null,
      resume,
      { ...resume, workExperiences: null },
      { ...resume, resumeType: 'MASTER', workExperiences: [] },
      { ...resume, postingPublicId: 'posting-b', workExperiences: [] },
    ]) {
      request.mockResolvedValueOnce({ data });
      await expect(loadReportCareers(postingId)).resolves.toBeNull();
    }
  });

  it('이력서 미존재만 미제공으로 바꾸고 재인증 실패와 서버 오류를 전파한다', async () => {
    request.mockRejectedValueOnce(new ApiError('미제공', 404, 'RESUME_NOT_FOUND'));
    await expect(loadReportCareers(postingId)).resolves.toBeNull();
    for (const error of [
      new ApiError('실패', 503),
      new ApiError('토큰 재발급', 403, undefined, undefined, { isReissueFailure: true }),
      new TypeError('network'),
    ]) {
      request.mockRejectedValueOnce(error);
      await expect(loadReportCareers(postingId)).rejects.toBe(error);
    }
  });

  it('지원자 조회에서 현재 프로필 연락처만 가져오고 미등록 프로필을 구별한다', async () => {
    request.mockResolvedValueOnce({
      data: {
        ApplicantDTO: { name: '가람', email: 'garam@example.test', address: '테스트 주소' },
        WorkExperienceDTO: [{ companyName: '공통 이력' }],
      },
    });
    await expect(loadReportProfile(signal)).resolves.toEqual({
      name: '가람',
      email: 'garam@example.test',
      phoneNumber: null,
      photoUrl: null,
    });
    expect(request).toHaveBeenCalledWith('/api/applicants', { signal });
    request.mockResolvedValueOnce({ data: { ApplicantDTO: null } });
    await expect(loadReportProfile()).resolves.toBeNull();
  });
});

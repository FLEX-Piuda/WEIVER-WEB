import { type ReactNode, useCallback, useState } from 'react';
import { ChevronLeft } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router';

import { Button } from '@/components/ui/button';
import { type ApiResourceState, useApiResource } from '@/hooks/use-api-resource';
import { ApiError } from '@/lib/api-client';
import { LOGIN_PATH } from '@/lib/auth-paths';
import { loadReportDetail, type ReportSessionDetail } from '@/lib/report-detail-api';
import { REPORTS_PATH } from '@/lib/report-paths';
import { useReportNavigation } from '../report-navigation';
import { createPostingLookup, type PostingResources } from './posting-resources';

import { sessionDate, SessionSelector } from './session-selector';
import { ReportSessionView, type ReportTab } from './session-view';
import { ReportCareers, ReportProfileHeader } from './summary';

function needsLogin(state: ApiResourceState<unknown>) {
  return (
    state.status === 'error' &&
    state.error instanceof ApiError &&
    (state.error.status === 401 || state.error.isReissueFailure)
  );
}

function RetryNotice({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="text-body2 text-text-secondary flex flex-wrap items-center gap-3 py-3">
      <p role="alert">{message}</p>
      {retry && (
        <Button type="button" variant="outline" className="h-9" onClick={retry}>
          다시 시도
        </Button>
      )}
    </div>
  );
}

function ReportSection<T>({
  resource,
  label,
  unavailable,
  children,
}: {
  resource: ReturnType<typeof useApiResource<T>>;
  label: string;
  unavailable?: string;
  children: (data: T) => ReactNode;
}) {
  const { state, retry } = resource;
  if (state.status === 'ready') return children(state.data);
  if (state.status === 'error') {
    if (unavailable && state.error instanceof ApiError && state.error.status === 404) {
      return <p className="text-body3 text-text-secondary">{unavailable}</p>;
    }
    return <RetryNotice message={label + ' 조회에 실패했어요.'} retry={retry} />;
  }
  return (
    <p role="status" className="text-body3 text-text-secondary py-2">
      {label} 불러오는 중
    </p>
  );
}

type TabSelection = { tab: ReportTab; onTabChange: (tab: ReportTab) => void };

function PostingSession({
  detail,
  resources,
  ...selection
}: TabSelection & {
  detail: ReportSessionDetail;
  resources: PostingResources;
}) {
  const posting = useApiResource(resources.posting);
  const sessions = useApiResource(resources.sessions);
  const profile = useApiResource(resources.profile);
  const careers = useApiResource(resources.careers);

  if ([posting.state, sessions.state, profile.state, careers.state].some(needsLogin)) {
    return <Navigate to={LOGIN_PATH} replace />;
  }
  const postingMissing =
    posting.state.status === 'error' &&
    posting.state.error instanceof ApiError &&
    posting.state.error.status === 404;
  return (
    <ReportSessionView
      detail={detail}
      {...selection}
      header={
        <>
          <ReportSection resource={profile} label="프로필">
            {(data) => <ReportProfileHeader profile={data} />}
          </ReportSection>
          <div className="min-w-0 space-y-2">
            <ReportSection resource={posting} label="공고 이름" unavailable="공고 정보 미제공">
              {(data) => (
                <h2 className="text-h4 text-text-primary wrap-anywhere">
                  <span>{data.companyName}</span> · <span>{data.positionName}</span>
                </h2>
              )}
            </ReportSection>
            {postingMissing ? (
              <p className="text-body3 text-text-secondary">회차 정보를 확인할 수 없어요.</p>
            ) : (
              <ReportSection
                resource={sessions}
                label="면접 회차"
                unavailable="회차 정보를 확인할 수 없어요."
              >
                {(items) => (
                  <SessionSelector sessions={items} selectedId={detail.interviewSessionId} />
                )}
              </ReportSection>
            )}
          </div>
        </>
      }
      careers={
        <ReportSection resource={careers} label="지원서 경력">
          {(data) => <ReportCareers careers={data} />}
        </ReportSection>
      }
    />
  );
}

function SelectedSession({
  sessionId,
  lookup,
  ...selection
}: TabSelection & { sessionId: string; lookup: ReturnType<typeof createPostingLookup> }) {
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const detail = await loadReportDetail(sessionId, signal);
      const resources = signal?.aborted ? null : lookup(detail.postingPublicId);
      return { detail, resources };
    },
    [sessionId, lookup],
  );
  const { state, retry } = useApiResource(load);
  if (state.status === 'loading') {
    return (
      <p role="status" className="text-body2 text-text-secondary py-6">
        선택한 회차의 리포트를 불러오고 있어요.
      </p>
    );
  }
  if (state.status === 'error') {
    if (needsLogin(state)) return <Navigate to={LOGIN_PATH} replace />;
    if (state.error instanceof ApiError && state.error.status === 404)
      return <RetryNotice message="리포트를 찾을 수 없어요." />;
    if (state.error instanceof ApiError && state.error.status === 403)
      return <RetryNotice message="이 리포트를 볼 권한이 없어요." />;
    return <RetryNotice message="리포트를 불러오지 못했어요." retry={retry} />;
  }
  const { detail, resources } = state.data;
  if (!resources) {
    return (
      <ReportSessionView
        detail={detail}
        {...selection}
        header={
          <p className="text-body2 text-text-secondary">{sessionDate(detail.startedAt)} 면접</p>
        }
      />
    );
  }
  return <PostingSession resources={resources} detail={detail} {...selection} />;
}

export default function ReportDetailRoute() {
  const { interviewSessionId = '' } = useParams();
  const navigation = useReportNavigation();
  const [lookup] = useState(() => createPostingLookup(navigation?.selectedReport));
  const [tab, setTab] = useState<ReportTab>('summary');
  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-15">
      <Link
        to={REPORTS_PATH}
        className="text-body3 text-text-secondary mb-5 inline-flex items-center gap-1 py-1 font-semibold"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        리포트 목록
      </Link>
      <h1 className="sr-only">회차별 역량 리포트</h1>
      <SelectedSession
        key={interviewSessionId}
        sessionId={interviewSessionId}
        lookup={lookup}
        tab={tab}
        onTabChange={setTab}
      />
    </main>
  );
}

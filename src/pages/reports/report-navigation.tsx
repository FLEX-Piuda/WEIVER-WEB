import { type ReactNode, useState } from 'react';
import { Outlet, useOutletContext } from 'react-router';

import { HeaderProfileMenu } from '@/components/common/header-profile-menu';
import { MemberLayoutView } from '@/components/common/member-layout';
import { useApiResource } from '@/hooks/use-api-resource';
import { loadReportProfile, type ReportProfile } from '@/lib/report-detail-api';
import type { PostingReport } from '@/lib/reports-api';

type ReportNavigation = {
  selectedReport: PostingReport | null;
  selectReport: (report: PostingReport) => void;
  profile: ReturnType<typeof useApiResource<ReportProfile | null>>;
};

export function ReportNavigationLayout({ headerPoints }: { headerPoints?: ReactNode }) {
  const [selectedReport, selectReport] = useState<PostingReport | null>(null);
  const profile = useApiResource(loadReportProfile);
  const { state, retry } = profile;
  return (
    <MemberLayoutView
      headerPoints={headerPoints}
      profile={
        <HeaderProfileMenu
          fullName={state.status === 'ready' ? state.data?.name : undefined}
          aria-busy={state.status === 'loading' || undefined}
          onRetryProfile={state.status === 'error' ? retry : undefined}
        />
      }
    >
      <Outlet context={{ selectedReport, selectReport, profile } satisfies ReportNavigation} />
    </MemberLayoutView>
  );
}

export function useReportNavigation() {
  return useOutletContext<ReportNavigation>();
}

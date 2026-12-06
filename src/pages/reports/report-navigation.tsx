import { useState } from 'react';
import { Outlet, useOutletContext } from 'react-router';

import type { PostingReport } from '@/lib/reports-api';

type ReportNavigation = {
  selectedReport: PostingReport | null;
  selectReport: (report: PostingReport) => void;
};

export function ReportNavigationLayout() {
  const [selectedReport, selectReport] = useState<PostingReport | null>(null);
  return <Outlet context={{ selectedReport, selectReport } satisfies ReportNavigation} />;
}

export function useReportNavigation() {
  return useOutletContext<ReportNavigation | null>();
}

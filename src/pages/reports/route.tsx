import { useSyncExternalStore } from 'react';

import { useApiResource } from '@/hooks/use-api-resource';
import { loadHomePoints } from '@/lib/home-api';
import { loadPostingReports } from '@/lib/reports-api';
import { HeaderPoints } from '@/pages/home/_components/points-summary';
import { useNavigate } from 'react-router';
import { reportDetailPath } from '@/lib/report-paths';

import { useReportNavigation } from './report-navigation';
import ReportsPage from './page';

function ConnectedHeaderPoints() {
  const { state } = useApiResource(loadHomePoints);
  return <HeaderPoints state={state} />;
}

const pointsViewport = () => window.matchMedia('(min-width: 40rem)');

function subscribeToPointsViewport(onChange: () => void) {
  const viewport = pointsViewport();
  viewport.addEventListener('change', onChange);
  return () => viewport.removeEventListener('change', onChange);
}

export function ReportHeaderPoints() {
  const visible = useSyncExternalStore(subscribeToPointsViewport, () => pointsViewport().matches);
  return visible ? <ConnectedHeaderPoints /> : null;
}

export default function ReportsRoute() {
  const navigate = useNavigate();
  const navigation = useReportNavigation();
  const { state, retry } = useApiResource(loadPostingReports);
  return (
    <ReportsPage
      state={state}
      onRetry={retry}
      onOpenReport={(report) => {
        navigation?.selectReport(report);
        navigate(reportDetailPath(report.sessions[0].interviewSessionId));
      }}
    />
  );
}

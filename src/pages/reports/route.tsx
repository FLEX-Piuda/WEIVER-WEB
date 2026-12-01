import { useSyncExternalStore } from 'react';

import { useApiResource } from '@/hooks/use-api-resource';
import { loadHomePoints } from '@/lib/home-api';
import { HeaderPoints } from '@/pages/home/_components/points-summary';
import { toast } from '@/store/toast-store';

import ReportsPage from './page';
import { sampleReports } from './sample-reports';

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
  return (
    <ReportsPage
      state={{ status: 'ready', reports: sampleReports }}
      preview
      onOpenReport={() =>
        toast.add({ type: 'info', title: '예시 공고예요. 상세 리포트는 준비 중이에요.' })
      }
    />
  );
}

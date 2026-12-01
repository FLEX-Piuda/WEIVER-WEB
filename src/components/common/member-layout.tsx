import type { ReactNode } from 'react';
import { Link, Outlet } from 'react-router';

import { ApplicantHeaderProfile } from '@/components/common/applicant-header-profile';
import { GlobalHeader } from '@/components/common/global-header';
import { MemberFooter } from '@/components/common/member-footer';
import { MemberHeaderNavigation } from '@/components/common/member-header-navigation';
import { ProtectedRouteGuard } from '@/components/common/protected-route-guard';

export function MemberLayoutView({
  headerPoints,
  profile,
  children,
}: {
  headerPoints?: ReactNode;
  profile: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="bg-bg-primary flex min-h-dvh flex-col">
      <GlobalHeader
        logo={
          <Link to="/home" aria-label="위버 홈">
            <img src="/weiver.svg" alt="위버" width={72} height={18} />
          </Link>
        }
        navigation={<MemberHeaderNavigation />}
        profile={
          <div className="flex items-center gap-3">
            {headerPoints ? <span className="hidden sm:inline-flex">{headerPoints}</span> : null}
            {profile}
          </div>
        }
      />
      <div className="flex-1">{children}</div>
      <MemberFooter />
    </div>
  );
}

export function MemberLayout({ headerPoints }: { headerPoints?: ReactNode }) {
  return (
    <ProtectedRouteGuard>
      <MemberLayoutView headerPoints={headerPoints} profile={<ApplicantHeaderProfile />}>
        <Outlet />
      </MemberLayoutView>
    </ProtectedRouteGuard>
  );
}

import { Link, matchPath, useLocation } from 'react-router';

import { MASTER_RESUME_PATH, PREPARATION_PATH } from '@/lib/preparation-paths';
import { REPORTS_PATH } from '@/lib/report-paths';

import { HeaderNavItem } from './global-header';

export function MemberHeaderNavigation() {
  const { pathname, search } = useLocation();
  const isMasterResume = Boolean(matchPath(MASTER_RESUME_PATH, pathname));
  const isPreparation =
    Boolean(matchPath({ path: PREPARATION_PATH, end: false }, pathname)) ||
    (isMasterResume && Boolean(new URLSearchParams(search).get('postingId')));
  return (
    <>
      <HeaderNavItem
        asChild
        active={Boolean(matchPath('/home', pathname)) || (isMasterResume && !isPreparation)}
      >
        <Link to="/home">홈</Link>
      </HeaderNavItem>
      <HeaderNavItem asChild active={isPreparation}>
        <Link to={PREPARATION_PATH}>지원준비</Link>
      </HeaderNavItem>
      <HeaderNavItem
        asChild
        active={Boolean(matchPath({ path: REPORTS_PATH, end: false }, pathname))}
      >
        <Link to={REPORTS_PATH}>역량 리포트</Link>
      </HeaderNavItem>
    </>
  );
}

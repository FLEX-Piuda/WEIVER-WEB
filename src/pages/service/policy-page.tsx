import { lazy, Suspense } from 'react';
import { Link, useSearchParams } from 'react-router';

import { getPublishedPolicyVersions, type PolicyKind } from '@/lib/policy-versions';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/service-paths';

const linkClass = 'text-body2 text-text-tertiary underline underline-offset-4';
const PolicyRevisionBody = lazy(() => import('./policy-revision-body'));

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const [params] = useSearchParams();
  const title = kind === 'privacy' ? '개인정보처리방침' : '이용약관';
  const path = kind === 'privacy' ? PRIVACY_PATH : TERMS_PATH;
  const versions = getPublishedPolicyVersions(kind);
  const [current, ...previous] = versions;
  const requestedId = params.get('version');
  const view = params.get('view');
  // 이번 공개 개정안은 최초 시행본의 개정안이다. 새 버전이 시행되면 그 전문이 기본 화면이 된다.
  const hasRevision = current?.id === 'initial';
  const currentLink = (
    <Link to={hasRevision ? `${path}?view=current` : path} className={linkClass}>
      {hasRevision ? '현재 시행 중인' : '현재'} {title} 보기
    </Link>
  );

  if (requestedId === null && view === 'history') {
    return (
      <>
        {currentLink}
        <h1 className="text-h2 mt-6 mb-8">{title} 이전 버전</h1>
        {previous.length ? (
          <ul className="divide-border-light divide-y">
            {previous.map(({ id, effectiveOn }) => (
              <li key={id} className="py-3">
                <Link to={`${path}?version=${encodeURIComponent(id)}`} className={linkClass}>
                  {effectiveOn ? `${effectiveOn} 시행` : '기존 공개본'}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body1 text-text-secondary">이전 버전이 없습니다.</p>
        )}
      </>
    );
  }

  if (hasRevision && requestedId === null && view !== 'current') {
    return (
      <>
        <Link to="/home" className={linkClass}>
          홈으로 돌아가기
        </Link>
        <h1 className="text-h2 mt-6 mb-2">{title}</h1>
        <div className="text-body2 mb-6 flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <span className="text-text-secondary">공개 개정안 · 시행일 미정</span>
          {currentLink}
        </div>
        <Suspense fallback={<p role="status">본문을 불러오는 중입니다.</p>}>
          <PolicyRevisionBody kind={kind} />
        </Suspense>
      </>
    );
  }

  const version = requestedId === null ? current : versions.find(({ id }) => id === requestedId);
  if (!version) {
    return (
      <>
        <h1 className="text-h2 mb-3">{title}</h1>
        <p className="text-body1 text-text-secondary mb-6">요청한 버전을 찾을 수 없습니다.</p>
        {currentLink}
      </>
    );
  }

  return (
    <>
      {version === current ? (
        <Link to="/home" className={linkClass}>
          홈으로 돌아가기
        </Link>
      ) : (
        currentLink
      )}
      <h1 className="text-h2 mt-6 mb-2">{title}</h1>
      <p className="text-body2 text-text-secondary mb-8 flex flex-wrap gap-x-4 gap-y-1">
        <span>{version === current ? '현재 시행 중' : '이전 버전'}</span>
        {hasRevision && (
          <Link to={path} className={linkClass}>
            공개 개정안 보기
          </Link>
        )}
        {version.announcedOn && (
          <span>
            공고일 <time dateTime={version.announcedOn}>{version.announcedOn}</time>
          </span>
        )}
        {version.effectiveOn && (
          <span>
            시행일 <time dateTime={version.effectiveOn}>{version.effectiveOn}</time>
          </span>
        )}
      </p>
      <div className="space-y-6">
        {version.sections.map(({ key, title, content }) => (
          <section key={key} className="border-border-light rounded-xl border bg-white p-6">
            <h2 className="text-h3 mb-5">{title}</h2>
            <p className="text-body1 text-text-secondary whitespace-pre-line">{content}</p>
          </section>
        ))}
      </div>
      {previous.length > 0 && (
        <div className="mt-8">
          <Link to={`${path}?view=history`} className={linkClass}>
            이전 버전 보기
          </Link>
        </div>
      )}
    </>
  );
}

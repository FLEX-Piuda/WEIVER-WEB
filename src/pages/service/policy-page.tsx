import { Link, useSearchParams } from 'react-router';

import { getPublishedPolicyVersions, type PolicyKind } from '@/lib/policy-versions';
import { PRIVACY_PATH, TERMS_PATH } from '@/lib/service-paths';

const linkClass = 'text-body2 text-text-tertiary underline underline-offset-4';

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const [params] = useSearchParams();
  const title = kind === 'privacy' ? '개인정보처리방침' : '이용약관';
  const path = kind === 'privacy' ? PRIVACY_PATH : TERMS_PATH;
  const versions = getPublishedPolicyVersions(kind);
  const [current, ...previous] = versions;
  const requestedId = params.get('version');
  const currentLink = (
    <Link to={path} className={linkClass}>
      현재 {title} 보기
    </Link>
  );

  if (requestedId === null && params.get('view') === 'history') {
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

import type { ComponentProps } from 'react';
import Markdown from 'markdown-to-jsx/react';

import type { PolicyKind } from '@/lib/policy-versions';

import privacy from '../../../docs/service/privacy.md?raw';
import terms from '../../../docs/service/terms.md?raw';

function PolicyTable(props: ComponentProps<'table'>) {
  return (
    <div
      role="region"
      aria-label="기능별 개인정보 처리 항목"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- 좁은 화면에서 표를 키보드로 가로 스크롤할 수 있게 한다.
      tabIndex={0}
      className="border-border-light focus-visible:ring-primary-600 my-5 overflow-x-auto rounded-lg border focus-visible:ring-2"
    >
      <table {...props} className="text-body2 w-full min-w-xl border-collapse text-left" />
    </div>
  );
}

const options = {
  disableParsingRawHTML: true,
  wrapper: 'article' as const,
  overrides: {
    h2: { props: { className: 'text-h3 text-text-primary mt-8 mb-3' } },
    p: { props: { className: 'my-3' } },
    ul: { props: { className: 'my-3 list-disc space-y-2 pl-5' } },
    ol: { props: { className: 'my-3 list-decimal space-y-2 pl-5' } },
    table: PolicyTable,
    th: { props: { scope: 'col', className: 'bg-bg-secondary px-3 py-2 font-semibold' } },
    td: { props: { className: 'border-border-light border-t px-3 py-2 align-top' } },
    a: { props: { className: 'text-primary-600 underline underline-offset-4' } },
  },
};

export default function PolicyRevisionBody({ kind }: { kind: PolicyKind }) {
  // 페이지 제목은 정책 화면이 제공한다. 본문은 저장소의 공개 문안을 그대로 사용한다.
  const source = (kind === 'privacy' ? privacy : terms).replace(/^# [^\n]+\n+/, '');
  return (
    <Markdown
      options={options}
      className="text-body1 text-text-secondary border-border-light rounded-xl border bg-white px-5 py-3 leading-relaxed sm:px-8 sm:py-5"
    >
      {source}
    </Markdown>
  );
}

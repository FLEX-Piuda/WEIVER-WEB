import { MemoryRouter, Route, Routes } from 'react-router';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getPublishedPolicyVersions, type PolicyVersion } from '@/lib/policy-versions';

import { PolicyPage } from '../policy-page';

vi.mock('@/lib/policy-versions', () => ({ getPublishedPolicyVersions: vi.fn() }));

const current: PolicyVersion = {
  id: '2026-04',
  announcedOn: '2026-03-20',
  effectiveOn: '2026-04-01',
  sections: [{ key: 'privacyPolicy', title: '수집 항목', content: '현재 시행 중인 방침 본문' }],
};

const previous: PolicyVersion = {
  id: '2026-01',
  announcedOn: '2025-12-20',
  effectiveOn: '2026-01-01',
  sections: [{ key: 'privacyPolicy', title: '수집 항목', content: '이전에 시행된 방침 본문' }],
};

function renderPolicyPage(versions: readonly PolicyVersion[], path = '/privacy') {
  vi.mocked(getPublishedPolicyVersions).mockReturnValue(versions);
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/terms" element={<PolicyPage kind="terms" />} />
        <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
      </Routes>
    </MemoryRouter>,
  );
}

afterEach(cleanup);

describe('공개 개정안과 현재 시행본 열람', () => {
  it.each([
    { kind: 'terms', title: '이용약관', key: 'serviceTerms', feature: /채용공고.{0,30}등록/ },
    { kind: 'privacy', title: '개인정보처리방침', key: 'privacyPolicy', feature: /음성 답변/ },
  ] as const)(
    '$title 기본 경로에서 개정안을 읽고 시행본을 확인한 뒤 돌아온다',
    async ({ kind, title, key, feature }) => {
      const user = userEvent.setup();
      const initial: PolicyVersion = {
        id: 'initial',
        announcedOn: null,
        effectiveOn: null,
        sections: [{ key, title, content: '기존에 시행 중인 정책 전문' }],
      };
      const path = `/${kind}`;
      renderPolicyPage([initial], path);
      expect(screen.getByRole('heading', { level: 1, name: title })).toBeVisible();
      expect(screen.getByText(/공개 개정안.*시행일 미정/)).toBeVisible();
      const revision = await screen.findByRole('article');
      expect(revision).toHaveTextContent('마스터 이력서');
      expect(revision).toHaveTextContent(feature);
      expect(screen.queryByText(initial.sections[0].content)).not.toBeInTheDocument();

      const currentLink = screen.getByRole('link', { name: `현재 시행 중인 ${title} 보기` });
      expect(currentLink).toHaveAttribute('href', `${path}?view=current`);
      await user.click(currentLink);
      expect(screen.getByText(initial.sections[0].content)).toBeVisible();
      expect(revision).not.toBeInTheDocument();

      const revisionLink = screen.getByRole('link', { name: '공개 개정안 보기' });
      expect(revisionLink).toHaveAttribute('href', path);
      await user.click(revisionLink);
      expect(await screen.findByRole('article')).toHaveTextContent(feature);
      expect(screen.queryByText(initial.sections[0].content)).not.toBeInTheDocument();
    },
  );
});

describe('개인정보처리방침 버전 열람', () => {
  it('기본 화면은 최신 전문만 표시하고 이전 버전 목록과 전문을 거쳐 현재 방침으로 돌아온다', async () => {
    const user = userEvent.setup();
    renderPolicyPage([current, previous]);
    expect(screen.getByText(current.sections[0].content)).toBeVisible();
    expect(screen.queryByText(/공개 개정안/)).not.toBeInTheDocument();
    expect(screen.queryByText(previous.sections[0].content)).not.toBeInTheDocument();

    const historyLink = screen.getByRole('link', { name: '이전 버전 보기' });
    expect(historyLink).toHaveAttribute('href', '/privacy?view=history');
    await user.click(historyLink);
    expect(screen.queryByText(current.sections[0].content)).not.toBeInTheDocument();
    expect(screen.queryByText(previous.sections[0].content)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /2026-04-01/ })).not.toBeInTheDocument();
    const previousLink = screen.getByRole('link', { name: /2026-01-01/ });
    expect(previousLink).toHaveAttribute('href', '/privacy?version=2026-01');

    await user.click(previousLink);
    expect(screen.getByText(previous.sections[0].content)).toBeVisible();
    expect(screen.queryByText(current.sections[0].content)).not.toBeInTheDocument();
    const currentLink = screen.getByRole('link', { name: '현재 개인정보처리방침 보기' });
    expect(currentLink).toHaveAttribute('href', '/privacy');
    await user.click(currentLink);
    expect(screen.getByText(current.sections[0].content)).toBeVisible();
    expect(screen.queryByText(previous.sections[0].content)).not.toBeInTheDocument();
  });

  it('등록되지 않은 버전 주소에는 유효한 전문 대신 현재 방침으로 가는 링크를 표시한다', () => {
    renderPolicyPage([current, previous], '/privacy?version=unknown');
    expect(screen.queryByText(current.sections[0].content)).not.toBeInTheDocument();
    expect(screen.queryByText(previous.sections[0].content)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '현재 개인정보처리방침 보기' })).toHaveAttribute(
      'href',
      '/privacy',
    );
  });

  it('공개된 버전이 하나이면 전문만 제공하고 이전 버전 링크를 숨긴다', () => {
    renderPolicyPage([current]);
    expect(screen.getByText(current.sections[0].content)).toBeVisible();
    expect(screen.queryByRole('link', { name: '이전 버전 보기' })).not.toBeInTheDocument();
  });
});

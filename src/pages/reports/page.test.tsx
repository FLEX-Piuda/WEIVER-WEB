import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { sampleReports } from './_storybook/fixtures';
import ReportsPage from './page';

afterEach(cleanup);

it('표시 이름이 같은 공고도 키보드로 선택하면 해당 공개 ID와 모든 회차를 한 번 전달한다', async () => {
  const user = userEvent.setup();
  const [selected, other] = sampleReports;
  const reports = [
    { ...other, companyName: selected.companyName, positionName: selected.positionName },
    selected,
  ];
  const onOpenReport = vi.fn();
  render(
    <ReportsPage
      state={{ status: 'ready', data: reports }}
      onOpenReport={onOpenReport}
      onRetry={vi.fn()}
    />,
  );

  const [firstCard, secondCard] = screen.getAllByRole('article', {
    name: '카카오페이 AI 서비스 기획',
  });
  expect(within(firstCard).getByText('1회 진행')).toBeVisible();
  expect(within(secondCard).getByText('2회 진행')).toBeVisible();
  expect(
    within(secondCard).getByRole('heading', { level: 2, name: selected.positionName }),
  ).toBeVisible();
  const action = { name: '카카오페이 AI 서비스 기획 리포트 확인하기' };
  await user.tab();
  expect(screen.getByRole('searchbox')).toHaveFocus();
  await user.tab();
  expect(within(firstCard).getByRole('button', action)).toHaveFocus();
  await user.tab();
  expect(within(secondCard).getByRole('button', action)).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onOpenReport).toHaveBeenCalledExactlyOnceWith(selected);
});

it('로딩, 재시도 가능한 실패, 공고 없는 성공을 구분한다', async () => {
  const user = userEvent.setup();
  const actions = { onOpenReport: vi.fn(), onRetry: vi.fn() };
  const { rerender } = render(<ReportsPage state={{ status: 'loading' }} {...actions} />);
  expect(screen.getByRole('status')).toHaveTextContent('역량 리포트를 불러오고 있어요.');
  expect(screen.getByRole('searchbox')).toBeDisabled();

  rerender(<ReportsPage state={{ status: 'error' }} {...actions} />);
  expect(screen.getByRole('alert')).toHaveTextContent('역량 리포트를 불러오지 못했어요.');
  await user.click(screen.getByRole('button', { name: '다시 시도' }));
  expect(actions.onRetry).toHaveBeenCalledOnce();

  rerender(<ReportsPage state={{ status: 'ready', data: [] }} {...actions} />);
  expect(screen.getByRole('status')).toHaveTextContent('아직 확인할 역량 리포트가 없어요.');
  expect(screen.getByRole('searchbox')).toBeEnabled();
});

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { exampleHome } from '../_storybook/fixtures';
import { HomeJobPostingCard } from './home-job-posting-card';

afterEach(cleanup);

it('홈 전용 준비 현황과 공고별 이동 동작을 유지한다', async () => {
  const user = userEvent.setup();
  const [posting, , withoutDocuments] = exampleHome.postings.data.postings;
  const onContinue = vi.fn();
  const { rerender } = render(<HomeJobPostingCard posting={posting} onContinue={onContinue} />);

  expect(screen.getByRole('heading', { level: 3, name: posting.positionName })).toBeVisible();
  expect(screen.getByText('2/3 준비 완료')).toBeVisible();
  expect(screen.getByText('2회 진행')).toBeVisible();
  await user.click(
    screen.getByRole('button', { name: '카카오페이 AI 서비스 기획 이어서 준비하기' }),
  );
  expect(onContinue).toHaveBeenCalledExactlyOnceWith(posting.id);

  rerender(<HomeJobPostingCard posting={withoutDocuments} />);
  expect(screen.getByText('등록된 서류 없음')).toBeVisible();
  expect(screen.getByRole('button', { name: 'CJ ENM 서비스 기획 이어서 준비하기' })).toBeDisabled();
});

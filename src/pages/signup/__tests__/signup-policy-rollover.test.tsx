import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import * as policies from '@/lib/policy-versions';

import { SignupAgreementsForm } from '../_components/signup-agreements-form';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

it('가입 중 시행일이 지나면 변경된 개인정보처리방침만 다시 동의한 뒤 제출한다', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-02-14T23:59:00+09:00'));
  const terms = policies.getPublishedPolicyVersions('terms');
  const [privacy] = policies.getPublishedPolicyVersions('privacy');
  const revisedPrivacy: policies.PolicyVersion = {
    ...privacy,
    id: 'revised-privacy',
    effectiveOn: '2026-02-15',
    sections: [{ ...privacy.sections[0], content: '문의 내역의 보유기간을 변경했습니다.' }],
  };
  vi.spyOn(policies, 'getPublishedPolicyVersions').mockImplementation((kind, now = new Date()) =>
    kind === 'terms'
      ? terms
      : policies.selectPublishedPolicyVersions([privacy, revisedPrivacy], now),
  );

  const user = userEvent.setup();
  const onComplete = vi.fn(async () => {});
  render(<SignupAgreementsForm description="가입 동의" onBack={vi.fn()} onComplete={onComplete} />);
  const selectAll = screen.getByRole('checkbox', { name: '모두 동의합니다.' });
  const privacyChoice = screen.getByRole('checkbox', { name: /개인정보 처리방침을 읽고/ });
  const submit = screen.getByRole('button', { name: '회원가입 완료' });
  await user.click(selectAll);
  expect(privacyChoice).toBeChecked();
  expect(submit).toBeEnabled();

  vi.setSystemTime(new Date('2026-02-15T00:00:00+09:00'));
  await user.click(submit);
  expect(onComplete).not.toHaveBeenCalled();
  expect(screen.getByText(revisedPrivacy.sections[0].content)).toBeVisible();
  expect(privacyChoice).not.toBeChecked();
  expect(selectAll).toBePartiallyChecked();
  for (const checkbox of screen.getAllByRole('checkbox')) {
    if (checkbox !== selectAll && checkbox !== privacyChoice) expect(checkbox).toBeChecked();
  }
  expect(submit).toBeDisabled();

  await user.click(privacyChoice);
  await user.click(submit);
  expect(onComplete).toHaveBeenCalledTimes(1);
});

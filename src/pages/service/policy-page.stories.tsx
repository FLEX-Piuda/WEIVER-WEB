import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect } from 'storybook/test';

import { PolicyPage } from './policy-page';

const meta = {
  title: 'Pages/Service/Policy',
  component: PolicyPage,
  decorators: [
    (Story, { args }) => (
      <MemoryRouter initialEntries={[`/${args.kind}`]}>
        <main className="mx-auto max-w-4xl p-6">
          <Story />
        </main>
      </MemoryRouter>
    ),
  ],
  args: { kind: 'terms' },
} satisfies Meta<typeof PolicyPage>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Terms: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: '이용약관' })).toBeVisible();
    await expect(canvas.getByText(/공개 개정안.*시행일 미정/)).toBeVisible();
    await expect(
      canvas.getByRole('link', { name: '현재 시행 중인 이용약관 보기' }),
    ).toHaveAttribute('href', '/terms?view=current');
    await expect(await canvas.findByRole('article')).toHaveTextContent(/채용공고.{0,30}등록/);
  },
};
export const Privacy: Story = {
  args: { kind: 'privacy' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: '개인정보처리방침' })).toBeVisible();
    await expect(canvas.getByText(/공개 개정안.*시행일 미정/)).toBeVisible();
    await expect(await canvas.findByRole('table')).toHaveTextContent('마스터 이력서');
    await expect(canvas.getByRole('article')).toHaveTextContent('음성 답변');
  },
};
export const Mobile: Story = {
  args: { kind: 'privacy' },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, fn, userEvent, within } from 'storybook/test';

import { HeaderProfileMenu } from '@/components/common/header-profile-menu';
import { MemberLayoutView } from '@/components/common/member-layout';
import { REPORTS_PATH } from '@/lib/report-paths';
import { HeaderPoints } from '@/pages/home/_components/points-summary';

import { sampleReports } from './_storybook/fixtures';
import ReportsPage from './page';

const meta = {
  title: 'Pages/Reports/List',
  component: ReportsPage,
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={[REPORTS_PATH]}>
        <MemberLayoutView
          headerPoints={<HeaderPoints state={{ status: 'ready', data: { balance: 300 } }} />}
          profile={<HeaderProfileMenu fullName="김민수" />}
        >
          <Story />
        </MemberLayoutView>
      </MemoryRouter>
    ),
  ],
  args: {
    state: {
      status: 'ready',
      data: sampleReports,
    },
    onOpenReport: fn(),
    onRetry: fn(),
  },
} satisfies Meta<typeof ReportsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('list', { name: '공고별 역량 리포트' })).toBeVisible();
    await expect(within(canvas.getByRole('main')).getAllByRole('listitem')).toHaveLength(3);
    await expect(canvas.getByRole('contentinfo')).toBeVisible();
    const first = within(canvas.getByRole('article', { name: '카카오페이 AI 서비스 기획' }));
    await expect(first.getByRole('heading', { level: 2, name: 'AI 서비스 기획' })).toBeVisible();
    await expect(first.getByText('2회 진행')).toBeVisible();
    await userEvent.click(
      first.getByRole('button', { name: '카카오페이 AI 서비스 기획 리포트 확인하기' }),
    );
    await expect(args.onOpenReport).toHaveBeenCalledTimes(1);
    await expect(args.onOpenReport).toHaveBeenCalledWith(sampleReports[0]);
  },
};

export const Search: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const search = canvas.getByRole('searchbox');
    const announcement = canvas.getByRole('status');
    await userEvent.type(search, '카카오');
    await expect(within(canvas.getByRole('main')).getAllByRole('listitem')).toHaveLength(1);
    await expect(canvas.getByRole('heading', { name: 'AI 서비스 기획' })).toBeVisible();
    await userEvent.clear(search);
    await userEvent.type(search, '  frontend  ');
    await expect(canvas.getByRole('status')).toHaveTextContent('검색 결과 1개');
    await expect(canvas.getByRole('heading', { name: 'Frontend Engineer' })).toBeVisible();
    await userEvent.type(search, '없는 포지션');
    await expect(announcement).toHaveTextContent('검색 결과가 없어요.');
    await userEvent.clear(search);
    await expect(announcement).toHaveTextContent('검색 결과 3개');
    await expect(within(canvas.getByRole('main')).getAllByRole('listitem')).toHaveLength(3);
  },
};

export const Mobile: Story = { globals: { viewport: { value: 'mobile1', isRotated: false } } };
export const Empty: Story = { args: { state: { status: 'ready', data: [] } } };
export const Loading: Story = { args: { state: { status: 'loading' } } };
export const Failed: Story = {
  args: { state: { status: 'error' } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '다시 시도' }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

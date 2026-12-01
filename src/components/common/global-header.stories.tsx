import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, fn, userEvent, within } from 'storybook/test';

import { GlobalHeader, HeaderNavItem } from './global-header';
import { HeaderProfileMenu } from './header-profile-menu';
import { MemberHeaderNavigation } from './member-header-navigation';

const meta = {
  title: 'Common/GlobalHeader',
  component: GlobalHeader,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <MemoryRouter initialEntries={['/preparation']}>
        <Story />
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof GlobalHeader>;

export default meta;
type Story = StoryObj<typeof meta>;

const onProfileClick = fn();

function HeaderExample({ fullName = '김민수' }: { fullName?: string | null }) {
  return (
    <GlobalHeader
      navigation={<MemberHeaderNavigation />}
      profile={<HeaderProfileMenu fullName={fullName} onClick={onProfileClick} />}
    />
  );
}

export const Default: Story = {
  render: () => <HeaderExample />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('link', { name: '지원준비' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await userEvent.click(canvas.getByRole('link', { name: '역량 리포트' }));
    await expect(canvas.getByRole('link', { name: '역량 리포트' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await expect(canvas.getByRole('link', { name: '지원준비' })).not.toHaveAttribute(
      'aria-current',
    );
    await userEvent.click(canvas.getByRole('button', { name: '김민수 프로필' }));
    await expect(onProfileClick).toHaveBeenCalled();
  },
};

export const WithoutProfile: Story = {
  args: {
    navigation: <HeaderNavItem href="/home">홈</HeaderNavItem>,
  },
};

export const MissingName: Story = {
  render: () => <HeaderExample fullName={null} />,
};

export const SingleCharacterName: Story = {
  render: () => <HeaderExample fullName="박준" />,
};

export const TwoCharacterLimit: Story = {
  render: () => <HeaderExample fullName="김하늘빛" />,
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('button', { name: '김하늘빛 프로필' }),
    ).toBeVisible();
  },
};

export const Narrow: Story = {
  render: () => (
    <div style={{ width: 360, maxWidth: '100%' }}>
      <HeaderExample />
    </div>
  ),
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

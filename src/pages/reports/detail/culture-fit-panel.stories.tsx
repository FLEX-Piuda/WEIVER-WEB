import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { reportAnalysisA, reportAnalysisB } from '@/mocks/fixtures/report-analysis';

import { CultureFitPanel } from './culture-fit-panel';

const meta = {
  title: 'Reports/CultureFitPanel',
  component: CultureFitPanel,
  args: { interviewSessionId: 'session-a', report: reportAnalysisA },
  decorators: [
    (Story) => (
      <main className="mx-auto max-w-4xl p-4">
        <Story />
      </main>
    ),
  ],
} satisfies Meta<typeof CultureFitPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const MissingValues: Story = {
  args: { interviewSessionId: 'session-b', report: reportAnalysisB },
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

export const EmptyAnalysis: Story = {
  args: { report: { ...reportAnalysisA, culture_analysis: {} } },
};

export const AxisEvidence: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', {
      name: '안정·질서 AI 스크립트 확인하기',
    });
    await userEvent.click(trigger);
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog', {
      name: '안정·질서 답변 근거',
    });
    await expect(
      within(dialog).getByText('이 축에 연결된 답변 근거와 해설이 제공되지 않았습니다.'),
    ).toBeVisible();
    await userEvent.click(within(dialog).getByRole('button', { name: '닫기' }));
    await expect(trigger).toHaveFocus();
  },
};

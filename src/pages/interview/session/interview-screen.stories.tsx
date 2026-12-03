import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/components/ui/button';

import { ErrorReportDialog } from './error-report-dialog';
import { InterviewScreen } from './interview-screen';

const meta = {
  title: 'Pages/Interviews/Session',
  component: InterviewScreen,
  parameters: { layout: 'fullscreen' },
  args: {
    companyName: '카카오뱅크',
    positionName: 'AI서비스기획',
    round: 'technical',
    started: false,
    finished: false,
    question: null,
    sequence: null,
    answerStatus: '질문 준비 중',
    elapsedSeconds: 0,
    cameraStream: null,
    errorAction: <ErrorReportDialog available onSubmit={fn(async () => {})} />,
    actions: (
      <Button type="button" disabled>
        답변하기
      </Button>
    ),
  },
} satisfies Meta<typeof InterviewScreen>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Starting: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('카카오뱅크 AI서비스기획 · 기술 면접')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: '곧, 1차 면접이 시작됩니다.' })).toBeVisible();
    await expect(
      canvas.getByText('면접 중에 문제가 생기면 오른쪽 오류 버튼을 클릭해 주세요.'),
    ).toBeVisible();
    await expect(canvas.queryByRole('progressbar')).not.toBeInTheDocument();
    await expect(canvas.queryByRole('button', { name: '면접 종료' })).not.toBeInTheDocument();
  },
};

export const Answering: Story = {
  args: {
    started: true,
    question: '팀원과 의견이 달랐던 상황에서\n어떻게 합의에 도달했나요?',
    sequence: 1,
    answerStatus: '답변 중',
    elapsedSeconds: 42,
    actions: <Button type="button">답변 완료</Button>,
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const show = canvas.getByRole('button', { name: '내 화면 보기' });
    const preview = canvas.getByRole('complementary', { name: '본인 화면 미리보기' });
    const question = canvas.getByRole('region', { name: '면접 질문' });
    const collapsedTop = question.getBoundingClientRect().top;
    await expect(show).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(show);
    const hide = canvas.getByRole('button', { name: '내 화면 숨기기' });
    await expect(hide).toHaveAttribute('aria-expanded', 'true');
    await expect(hide).toHaveFocus();
    await waitFor(() => {
      const videoRect = preview.getBoundingClientRect();
      const questionRect = question.getBoundingClientRect();
      expect(videoRect.height).toBeGreaterThanOrEqual(210);
      expect(questionRect.top).toBeGreaterThan(videoRect.bottom);
      expect(
        Math.abs(
          videoRect.left + videoRect.width / 2 - (questionRect.left + questionRect.width / 2),
        ),
      ).toBeLessThan(2);
    });
    await expect(canvas.getByText('답변 중')).toBeVisible();
    await expect(canvas.getByText('00:42')).toBeVisible();
    await expect(canvas.getByRole('heading', { name: /팀원과 의견이/ })).toBeVisible();
    await userEvent.click(hide);
    await expect(show).toHaveFocus();
    await waitFor(() =>
      expect(Math.abs(question.getBoundingClientRect().top - collapsedTop)).toBeLessThan(2),
    );
    await expect(canvas.getByText('00:42')).toBeVisible();
    await expect(canvas.getByRole('button', { name: '답변 완료' })).toBeEnabled();
  },
};

export const PreviewShown: Story = {
  args: Answering.args,
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: '내 화면 보기' }));
  },
};

export const SecondRound: Story = {
  args: { ...Answering.args, round: 'personality', sequence: 6 },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('heading', {
        name: '2차 면접 - 인적성 면접을 진행하고 있어요.',
      }),
    ).toBeVisible();
  },
};

export const Finished: Story = {
  args: { started: true, finished: true, errorAction: <Button type="button">면접 완료</Button> },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: '면접이 완료되었어요.' })).toBeVisible();
    await expect(canvas.getByText('오른쪽 버튼을 클릭해 면접을 완료하세요.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: '면접 완료' })).toBeVisible();
    await expect(canvas.queryByRole('button', { name: '오류가 있어요' })).not.toBeInTheDocument();
  },
};

export const ErrorReport: Story = {
  args: Answering.args,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: '오류가 있어요' }));
    const dialog = within(canvasElement.ownerDocument.body).getByRole('dialog');
    await expect(within(dialog).getByRole('button', { name: '확인' })).toBeDisabled();
    await userEvent.type(within(dialog).getByLabelText('오류 내용'), '질문 음성이 들리지 않아요.');
    await userEvent.click(within(dialog).getByRole('button', { name: '확인' }));
    await expect(dialog).not.toBeInTheDocument();
  },
};

export const DeviceReconnecting: Story = {
  args: {
    ...Answering.args,
    alerts: (
      <div
        role="alert"
        className="text-body2 border-border-light bg-bg-secondary rounded-xl border px-4 py-3"
      >
        카메라 연결이 끊겨 재연결을 시도하고 있어요.
      </div>
    ),
  },
};

export const DeviceRecoveryFailed: Story = {
  args: {
    ...Answering.args,
    alerts: (
      <div
        role="alert"
        className="text-body2 border-border-light bg-bg-secondary flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3"
      >
        <p>마이크에 다시 연결하지 못했어요. 브라우저의 마이크 권한을 확인해 주세요.</p>
        <Button type="button" variant="outline" size="xs">
          마이크 다시 연결
        </Button>
      </div>
    ),
  },
};

export const Mobile: Story = {
  args: Answering.args,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

export const MobilePreview: Story = {
  ...PreviewShown,
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

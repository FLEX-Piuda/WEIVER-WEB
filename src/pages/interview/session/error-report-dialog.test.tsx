import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorReportDialog } from './error-report-dialog';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
describe('오류 신고 복구', () => {
  it('닫은 신고가 종료 후 실패해도 작성 내용을 다시 열어 재시도를 제공한다', async () => {
    let reject!: (reason: Error) => void;
    const submit = vi.fn(
      () =>
        new Promise<void>((_, fail) => {
          reject = fail;
        }),
    );
    const { rerender } = render(<ErrorReportDialog available onSubmit={submit} />);
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    fireEvent.change(screen.getByLabelText('오류 내용'), {
      target: { value: '마지막 질문이 멈췄어요.' },
    });
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    rerender(<ErrorReportDialog available onSubmit={submit} showTrigger={false} />);
    await act(async () => reject(new Error('offline')));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByLabelText('오류 내용')).toHaveValue('마지막 질문이 멈췄어요.');
    expect(screen.getByRole('button', { name: '확인' })).toBeEnabled();
  });
  it('요청이 진행 중이어도 닫아서 면접을 계속할 수 있고 작성 내용을 유지한다', async () => {
    const submit = vi.fn(() => new Promise<void>(() => {}));
    render(<ErrorReportDialog available onSubmit={submit} />);
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    fireEvent.change(screen.getByLabelText('오류 내용'), { target: { value: '음성이 끊겼어요.' } });
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    fireEvent.click(screen.getByRole('button', { name: '닫기' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    expect(screen.getByLabelText('오류 내용')).toHaveValue('음성이 끊겼어요.');
    expect(submit).toHaveBeenCalledOnce();
    cleanup();
    await act(async () => {});
  });

  it('20초 응답이 없으면 요청을 중단하고 같은 내용으로 재시도할 수 있다', async () => {
    vi.useFakeTimers();
    const submit = vi.fn(() => new Promise<void>(() => {}));
    render(<ErrorReportDialog available onSubmit={submit} />);
    fireEvent.click(screen.getByRole('button', { name: '오류가 있어요' }));
    fireEvent.change(screen.getByLabelText('오류 내용'), { target: { value: '음성이 끊겼어요.' } });
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    await act(() => vi.advanceTimersByTimeAsync(20_000));
    expect(screen.getByRole('alert')).toHaveTextContent('다시 시도');
    expect((submit.mock.calls[0] as unknown as [string, AbortSignal])[1].aborted).toBe(true);
    expect(screen.getByRole('button', { name: '확인' })).toBeEnabled();
    expect(screen.getByLabelText('오류 내용')).toHaveValue('음성이 끊겼어요.');
    submit.mockResolvedValueOnce();
    fireEvent.click(screen.getByRole('button', { name: '확인' }));
    await act(async () => {});
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

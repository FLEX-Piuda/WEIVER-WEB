import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { reportAnalysisA, reportAnalysisB } from '@/mocks/fixtures/report-analysis';

import { SkillFitPanel } from './skill-fit-panel';

afterEach(cleanup);

describe('SkillFitPanel', () => {
  it('미평가 꼭짓점을 건너뛰고 전체 평가가 있을 때만 면을 채운다', () => {
    const { rerender } = render(<SkillFitPanel interviewSessionId="a" report={reportAnalysisA} />);
    const growth = screen.getByRole('article', { name: '성장가능성' });
    expect(within(growth).getByText('4/5점')).toBeVisible();
    expect(
      within(screen.getByRole('article', { name: '논리성' })).getByText('미평가'),
    ).toBeVisible();
    const chart = () => screen.getByText('성장가능성', { selector: 'text' }).closest('svg')!;
    expect(chart().querySelectorAll('circle')).toHaveLength(5);
    expect(chart().querySelectorAll('polygon')).toHaveLength(5);
    rerender(<SkillFitPanel interviewSessionId="b" report={reportAnalysisB} />);
    expect(chart().querySelectorAll('circle')).toHaveLength(6);
    expect(chart().querySelectorAll('polygon')).toHaveLength(6);
    expect(screen.getByText('Lv.5 · 5/5점')).toBeVisible();
  });

  it('새 회차가 주어지면 이전에 연 대화상자와 답변 원문을 폐기한다', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SkillFitPanel interviewSessionId="a" report={reportAnalysisA} />);
    await user.click(screen.getByRole('button', { name: '성장가능성 AI 스크립트 확인하기' }));
    const dialog = screen.getByRole('dialog', { name: '성장가능성 답변 근거' });
    expect(within(dialog).getAllByRole('blockquote')).toHaveLength(2);
    rerender(<SkillFitPanel interviewSessionId="b" report={reportAnalysisB} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByText('다음 배포에서 입력 단계를 바꾸고 효과를 다시 확인했습니다.'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '성장가능성 AI 스크립트 확인하기' }));
    expect(screen.getByRole('blockquote')).toHaveTextContent('코드 리뷰에서 받은 피드백');
  });

  it('분석 누락과 실패 상태를 구분한다', () => {
    const { rerender } = render(
      <SkillFitPanel
        interviewSessionId="a"
        report={{ ...reportAnalysisA, skill_analysis: null }}
      />,
    );
    expect(screen.getByText('이 회차의 스킬핏 분석이 없습니다.')).toBeVisible();
    rerender(
      <SkillFitPanel
        interviewSessionId="a"
        report={{ ...reportAnalysisA, skill_analysis: { status: 'failed' } }}
      />,
    );
    expect(screen.getByText('스킬핏 분석을 완료하지 못했습니다.')).toBeVisible();
  });
});

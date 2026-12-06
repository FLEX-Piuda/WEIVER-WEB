import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { reportAnalysisA, reportAnalysisB } from '@/mocks/fixtures/report-analysis';

import { CultureFitPanel } from './culture-fit-panel';

afterEach(cleanup);

function renderAnalysis(cultureAnalysis: unknown) {
  return render(
    <CultureFitPanel
      interviewSessionId="session-a"
      report={{ ...reportAnalysisA, culture_analysis: cultureAnalysis }}
    />,
  );
}

describe('컬처핏 분석', () => {
  it.each([
    [0, 0, '공격적 혁신가'],
    [0, -0.1, '포용적 혁신가'],
    [-0.1, 0, '전략적 수호자'],
    [-0.1, -0.1, '안정적 조력가'],
    [Infinity, 0, '미제공'],
    [0.2, undefined, '미제공'],
  ])('좌표 (%s, %s)의 유형을 %s로 표시한다', (x, y, expectedStyle) => {
    renderAnalysis({ culture_axis: { x_axis: x, y_axis: y } });
    expect(screen.getByRole('heading', { name: String(expectedStyle) })).toBeVisible();
    expect(screen.getByText('상위 축 미제공')).toBeVisible();
  });

  it('반올림 전 원점수로 순위를 구하고 같은 원점수는 축의 표시 순서를 따른다', () => {
    renderAnalysis({
      culture_axis_scores: {
        openness_to_change: 0.841,
        self_enhancement: 0.843,
        conservation: 0.843,
        self_transcendence: 0.843,
      },
    });
    const ranked = within(screen.getByRole('list', { name: '상위 축' })).getAllByRole('listitem');
    expect(ranked.map((item) => item.textContent)).toEqual(['성과·영향 84%', '안정·질서 84%']);
  });

  it('축 점수와 하위 가치를 각각 판독해 0, 누락, 범위 밖 값을 구분한다', () => {
    renderAnalysis({
      culture_axis_scores: {
        openness_to_change: 0,
        self_enhancement: '0.9',
        self_transcendence: -0.01,
      },
      extracted_culturefit: { 안전: 0, 순응: 0.4, 전통: 1.1 },
    });
    const cards = screen.getAllByRole('article');
    expect(cards).toHaveLength(4);
    expect(within(cards[0]).getByText('0%', { exact: true })).toBeVisible();
    expect(within(cards[0]).getAllByText('미제공')).toHaveLength(3);
    expect(within(cards[2]).getByText('0%', { exact: true })).toBeVisible();
    expect(within(cards[2]).getByText('40%', { exact: true })).toBeVisible();
    expect(within(cards[2]).getAllByText('미제공')).toHaveLength(2);
    expect(
      within(screen.getByRole('list', { name: '상위 축' })).getAllByRole('listitem'),
    ).toHaveLength(1);
  });

  it.each([null, {}, [], { extracted_culturefit: {} }])(
    '분석이 비어 있으면 해당 회차 안내를 표시한다',
    (empty) => {
      renderAnalysis(empty);
      expect(screen.getByRole('status')).toHaveTextContent('이 회차의 컬처핏 분석이 없습니다.');
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    },
  );

  it('다른 회차로 교체하면 열린 축 근거를 닫고 새 회차 값을 읽는다', () => {
    const { rerender } = renderAnalysis(reportAnalysisA.culture_analysis);
    fireEvent.click(screen.getByRole('button', { name: '안정·질서 AI 스크립트 확인하기' }));
    expect(screen.getByRole('dialog', { name: '안정·질서 답변 근거' })).toBeVisible();
    rerender(<CultureFitPanel interviewSessionId="session-b" report={reportAnalysisB} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '미제공' })).toBeVisible();
    expect(within(screen.getAllByRole('article')[2]).getAllByText('0%')).toHaveLength(2);
  });
});

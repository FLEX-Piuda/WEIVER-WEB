import { describe, expect, it } from 'vitest';

import { getReportReasons, getReportStatusMessage, getSkillFitScore } from '../report-analysis';
import { getCultureFitStyle } from '../report-culture-style';

describe('회차별 분석 값', () => {
  it.each([
    [0, 0, '공격적 혁신가'],
    [0, -0.2, '포용적 혁신가'],
    [-0.1, 0, '전략적 수호자'],
    [-0.1, -0.2, '안정적 조력가'],
  ])('좌표 (%s, %s)의 스타일은 %s이다', (x, y, expected) => {
    expect(getCultureFitStyle({ culture_axis: { x_axis: x, y_axis: y } })).toBe(expected);
  });

  it.each([null, [], {}, { x_axis: 1 }, { x_axis: '0', y_axis: 1 }, { x_axis: 0, y_axis: NaN }])(
    '비정상 좌표는 스타일이 없다',
    (axis) => expect(getCultureFitStyle({ culture_axis: axis })).toBeNull(),
  );

  it('유한한 종합점수 원문과 누락을 구별한다', () => {
    for (const score of [0, 77, 2.5]) {
      expect(getSkillFitScore({ overall_score: score })).toBe(score);
    }
    for (const analysis of [null, [], {}, { overall_score: '77' }, { overall_score: Infinity }]) {
      expect(getSkillFitScore(analysis)).toBeNull();
    }
  });

  it.each(['partial', 'failed', 'other'])(
    '미완료·미지원 상태 %s의 중간 결과를 숨긴다',
    (status) => {
      const analysis = {
        status,
        overall_score: 77,
        criteria_summary: {
          learning: { assessment_status: 'scored', score: 4, rationale: '임시 분석' },
        },
      };
      expect(getSkillFitScore(analysis)).toBeNull();
      expect(getReportReasons(analysis)).toEqual([]);
    },
  );

  it('일부 사유가 있으면 일곱 항목의 원문, 미평가 상태, 누락을 구별한다', () => {
    const reasons = getReportReasons({
      status: 'complete',
      criteria_summary: {
        technical_accuracy: {
          rationale: '반례를 설명했습니다.',
          assessment_status: 'scored',
          score: 4,
        },
        learning: { rationale: '추가 답변이 필요합니다.', assessment_status: 'not_observed' },
        logic: { rationale: '    ' },
        unknown: { rationale: '저장된 기타 평가' },
      },
    });
    expect(reasons.map(({ label }) => label)).toEqual([
      '기술 정확성',
      '성장가능성',
      '일관성',
      '문제해결력',
      '논리성',
      '협업 및 팀워크',
      '대처능력',
    ]);
    expect(reasons[0]).toMatchObject({ rationale: '반례를 설명했습니다.', unassessed: false });
    expect(reasons[1]).toMatchObject({ rationale: '추가 답변이 필요합니다.', unassessed: true });
    expect(reasons.slice(2).every(({ rationale }) => rationale === null)).toBe(true);
  });

  it.each([
    null,
    {},
    { criteria_summary: { technical_accuracy: { rationale: '  ' } } },
    { criteria_summary: { unknown: { rationale: '다른 평가' } } },
  ])('표시할 사유가 없으면 빈 목록을 반환한다', (analysis) => {
    expect(getReportReasons(analysis)).toEqual([]);
  });

  it.each([
    ['STARTED', '아직 이 회차의 분석 결과가 없어요.'],
    ['FINISHED', '아직 이 회차의 분석 결과가 없어요.'],
    ['TRANSCRIPT_SAVED', '이 회차의 리포트를 준비하고 있어요.'],
    ['REPORT_REQUESTED', '이 회차의 리포트를 준비하고 있어요.'],
    ['FAILED', '이 회차의 리포트를 생성하지 못했어요.'],
    ['REPORT_COMPLETED', '이 회차의 결과가 제공되지 않았어요.'],
    ['UNKNOWN', '이 회차의 결과가 제공되지 않았어요.'],
  ])('리포트가 없는 %s 상태를 안내한다', (status, expected) => {
    expect(getReportStatusMessage(status)).toBe(expected);
  });
});

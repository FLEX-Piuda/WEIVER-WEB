import { describe, expect, it } from 'vitest';

import { getReportReasons } from '@/lib/report-analysis';

import { readSkillAnalysis } from './skill-analysis';

describe('요약과 스킬핏의 역량 해석', () => {
  it('항목 키와 내부 역량이 다른 행을 다른 항목의 결과로 표시하지 않는다', () => {
    const analysis = {
      status: 'complete',
      criteria_summary: {
        learning: {
          criterion: 'logic',
          assessment_status: 'scored',
          score: 4,
          rationale: '논리성 근거',
        },
        logic: {
          criterion: 'logic',
          assessment_status: 'scored',
          score: 3,
          rationale: '대안을 비교했습니다.',
        },
      },
    };
    const reasons = getReportReasons(analysis);
    const skill = readSkillAnalysis(analysis);
    expect(reasons.find((row) => row.label === '성장가능성')?.rationale).toBeNull();
    expect(reasons.find((row) => row.label === '논리성')).toMatchObject({
      rationale: '대안을 비교했습니다.',
      unassessed: false,
    });
    if (skill.state !== 'ready') throw new Error('논리성의 유효한 평가가 필요합니다.');
    expect(skill.skills.find((row) => row.key === 'learning')).toMatchObject({
      rationale: '평가 사유 미제공',
      score: null,
    });
    expect(skill.skills.find((row) => row.key === 'logic')).toMatchObject({
      rationale: '대안을 비교했습니다.',
      score: 3,
    });
  });

  it('scored여도 1~5점을 벗어난 점수는 두 화면 모두 미평가로 판독하고 사유를 유지한다', () => {
    const row = { assessment_status: 'scored', score: 0, rationale: '추가 관찰이 필요합니다.' };
    const analysis = { criteria_summary: { learning: row } };
    expect(
      getReportReasons(analysis).find((reason) => reason.label === '성장가능성'),
    ).toMatchObject({ rationale: row.rationale, unassessed: true });
    const skill = readSkillAnalysis(analysis);
    if (skill.state !== 'ready') throw new Error('저장된 사유가 누락됐습니다.');
    expect(skill.skills.find((skill) => skill.key === 'learning')).toMatchObject({
      rationale: row.rationale,
      score: null,
    });
  });

  it('리포트 상태와 행의 criterion이 없는 과거 응답에서 유효 점수와 사유만 있는 행을 구분한다', () => {
    const analysis = {
      criteria_summary: {
        learning: { assessment_status: 'scored', score: 4, rationale: '학습 기록을 반영했습니다.' },
        technical_accuracy: { rationale: '  이전 회차의 사유  ' },
      },
    };
    const reasons = getReportReasons(analysis);
    expect(reasons.find((row) => row.label === '성장가능성')).toMatchObject({
      rationale: '학습 기록을 반영했습니다.',
      unassessed: false,
    });
    expect(reasons.find((row) => row.label === '기술 정확성')).toMatchObject({
      rationale: '  이전 회차의 사유  ',
      unassessed: true,
    });
    const skill = readSkillAnalysis(analysis);
    if (skill.state !== 'ready') throw new Error('과거 리포트가 누락됐습니다.');
    expect(skill.technical).toMatchObject({ rationale: '  이전 회차의 사유  ', score: null });
    expect(skill.skills.find((row) => row.key === 'learning')).toMatchObject({
      rationale: '학습 기록을 반영했습니다.',
      score: 4,
    });
  });
});

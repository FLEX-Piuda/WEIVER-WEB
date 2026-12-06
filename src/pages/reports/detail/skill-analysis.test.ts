import { describe, expect, it } from 'vitest';

import { reportAnalysisA } from '@/mocks/fixtures/report-analysis';

import { readSkillAnalysis } from './skill-analysis';

describe('스킬핏 원문 해석', () => {
  it('완성된 리포트의 점수·사유와 미평가를 구분한다', () => {
    const result = readSkillAnalysis(reportAnalysisA.skill_analysis);
    expect(result.state).toBe('ready');
    if (result.state !== 'ready') throw new Error('완성된 스킬핏 리포트가 필요합니다.');
    expect(result.technical).toMatchObject({
      label: '기술 정확성',
      score: 4,
      rationale: '캐시와 재검증 절차를 구분했습니다.',
    });
    expect(result.skills.map((s) => [s.label, s.score])).toEqual([
      ['성장가능성', 4],
      ['일관성', 3],
      ['문제해결력', 4],
      ['논리성', null],
      ['협업 및 팀워크', 5],
      ['대처능력', 3],
    ]);
  });

  it('전달된 ID 순서로 같은 역량의 활성 인용만 읽고 원문과 서로 다른 ID를 보존한다', () => {
    const first = { id: 'one', criterion: 'learning', status: 'active', quote: ' 원문 ' };
    const second = { ...first, id: 'two' };
    const result = readSkillAnalysis({
      criteria_summary: {
        learning: {
          assessment_status: 'scored',
          score: 5,
          evidence_ids: ['two', 'one', 'two', 'missing', 'other', 'old', 'blank', null],
          context_evidence_ids: ['context'],
        },
      },
      evidence: [
        first,
        second,
        { ...first, id: 'other', criterion: 'logic' },
        { ...first, id: 'old', status: 'retracted' },
        { ...first, id: 'blank', quote: '   ' },
        { ...first, id: 'context' },
        null,
      ],
    });
    if (result.state !== 'ready') throw new Error('구버전 리포트의 개별 평가가 누락됐습니다.');
    expect(result.skills[0].quotes.map((q) => [q.id, q.quote])).toEqual([
      ['two', ' 원문 '],
      ['one', ' 원문 '],
    ]);
    expect(result.technical.rationale).toBe('평가 사유 미제공');
    expect(result.technical.score).toBeNull();
  });

  it.each(['', ' \t '])('빈 근거 ID %j만 남은 구형 응답은 빈 분석이다', (id) => {
    expect(
      readSkillAnalysis({
        criteria_summary: { learning: { evidence_ids: [id, 'missing'] } },
        evidence: [{ id, criterion: 'learning', status: 'active', quote: '연결되지 않은 답변' }],
      }).state,
    ).toBe('empty');
  });

  it('평가와 함께 온 공백 ID는 제외하고 유효 ID는 원본 그대로 연결한다', () => {
    const record = { criterion: 'learning', status: 'active', quote: '측정 결과를 검토했습니다.' };
    const valid = { ...record, id: ' answer-1 ' };
    const result = readSkillAnalysis({
      criteria_summary: {
        learning: { assessment_status: 'scored', score: 4, evidence_ids: ['', ' ', valid.id] },
      },
      evidence: [{ ...record, id: '' }, { ...record, id: ' ' }, valid],
    });
    expect(result).toMatchObject({ state: 'ready' });
    if (result.state === 'ready') {
      expect(result.skills[0].quotes.map(({ id }) => id)).toEqual([valid.id]);
    }
  });

  it.each([
    ['scored', '4'],
    ['scored', 6],
    ['scored', 0],
    ['scored', 2.5],
    ['not_observed', 4],
  ])('상태 %s, 점수 %s는 미평가로 처리한다', (status, score) => {
    const result = readSkillAnalysis({
      criteria_summary: { technical_accuracy: { assessment_status: status, score } },
    });
    if (result.state !== 'ready') throw new Error('스킬핏 항목이 누락됐습니다.');
    expect(result.technical.score).toBeNull();
  });

  it.each([
    null,
    [],
    {},
    { criteria_summary: {} },
    { criteria_summary: { unknown: {} } },
    { criteria_summary: { learning: {} } },
    { criteria_summary: { learning: { criterion: 'learning' } } },
    { criteria_summary: { learning: { criterion: 'logic' } } },
    { status: 'pending', criteria_summary: { technical_accuracy: {} } },
  ])('해석 가능한 평가가 없으면 빈 분석이다', (value) => {
    expect(readSkillAnalysis(value).state).toBe('empty');
  });

  it.each(['partial', 'failed'])('미완료 상태 %s에서는 개별 점수를 노출하지 않는다', (status) => {
    expect(readSkillAnalysis({ ...reportAnalysisA.skill_analysis, status }).state).toBe(
      'incomplete',
    );
  });
});

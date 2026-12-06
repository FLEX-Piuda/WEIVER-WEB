import { isRecord } from './is-record';

const criterionLabels = {
  technical_accuracy: '기술 정확성',
  learning: '성장가능성',
  consistency: '일관성',
  problem_solving: '문제해결력',
  logic: '논리성',
  collaboration: '협업 및 팀워크',
  adaptability: '대처능력',
};

// 상태 필드가 없던 과거 분석도 세션에 저장된 점수와 사유를 제공한다.
function hasSkillResult(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && (value.status === undefined || value.status === 'complete');
}

export function getSkillFitScore(skillAnalysis: unknown): number | null {
  const score = hasSkillResult(skillAnalysis) ? skillAnalysis.overall_score : null;
  return typeof score === 'number' && Number.isFinite(score) ? score : null;
}

export function getReportReasons(skillAnalysis: unknown) {
  const criteria = hasSkillResult(skillAnalysis) ? skillAnalysis.criteria_summary : null;
  if (!isRecord(criteria)) return [];

  const rows = Object.entries(criterionLabels).map(([key, label]) => {
    const value = criteria[key];
    const item = isRecord(value) ? value : null;
    const text = item?.rationale;
    const rationale = typeof text === 'string' && text.trim() ? text : null;
    return {
      label,
      rationale,
      unassessed: rationale !== null && item?.assessment_status !== 'scored',
    };
  });

  return rows.some(({ rationale }) => rationale !== null) ? rows : [];
}

export function getReportStatusMessage(status: string): string {
  switch (status) {
    case 'STARTED':
    case 'WAITING_FOR_QUESTION':
    case 'QUESTION_READY':
    case 'FINISHED':
      return '아직 이 회차의 분석 결과가 없어요.';
    case 'TRANSCRIPT_SAVE_REQUESTED':
    case 'TRANSCRIPT_SAVED':
    case 'REPORT_REQUESTED':
      return '이 회차의 리포트를 준비하고 있어요.';
    case 'FAILED':
      return '이 회차의 리포트를 생성하지 못했어요.';
    default:
      return '이 회차의 결과가 제공되지 않았어요.';
  }
}

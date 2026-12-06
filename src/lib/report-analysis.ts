import { isRecord } from './is-record';

const skillCriteria = [
  ['technical_accuracy', '기술 정확성'],
  ['learning', '성장가능성'],
  ['consistency', '일관성'],
  ['problem_solving', '문제해결력'],
  ['logic', '논리성'],
  ['collaboration', '협업 및 팀워크'],
  ['adaptability', '대처능력'],
] as const;

export type SkillCriterionKey = (typeof skillCriteria)[number][0];

// 상태 필드가 없던 과거 분석도 세션에 저장된 점수와 사유를 제공한다.
function hasSkillResult(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && (value.status === undefined || value.status === 'complete');
}

export function getSkillFitScore(skillAnalysis: unknown): number | null {
  const score = hasSkillResult(skillAnalysis) ? skillAnalysis.overall_score : null;
  return typeof score === 'number' && Number.isFinite(score) ? score : null;
}

function nonBlankText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function getSkillCriterionRows(skillAnalysis: unknown) {
  const criteria = hasSkillResult(skillAnalysis) ? skillAnalysis.criteria_summary : null;
  if (!isRecord(criteria)) return [];

  return skillCriteria.map(([key, label]) => {
    const raw = criteria[key];
    const row =
      isRecord(raw) && (raw.criterion === undefined || raw.criterion === key) ? raw : null;
    const status = nonBlankText(row?.assessment_status);
    const score = row?.score;
    const scored =
      status === 'scored' &&
      typeof score === 'number' &&
      Number.isInteger(score) &&
      score >= 1 &&
      score <= 5;
    return {
      key,
      label,
      status,
      rationale: nonBlankText(row?.rationale),
      score: scored ? score : null,
      evidenceIds: Array.isArray(row?.evidence_ids)
        ? row.evidence_ids.filter((id): id is string => typeof id === 'string')
        : [],
    };
  });
}

export function getReportReasons(skillAnalysis: unknown) {
  const rows = getSkillCriterionRows(skillAnalysis).map(({ label, rationale, score, status }) => ({
    label,
    rationale,
    unassessed: score === null && (rationale !== null || status === 'scored'),
  }));
  return rows.some(({ rationale, unassessed }) => rationale !== null || unassessed) ? rows : [];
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

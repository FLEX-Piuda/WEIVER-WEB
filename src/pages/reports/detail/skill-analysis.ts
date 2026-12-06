import { isRecord } from '@/lib/is-record';

const technicalCriterion = ['technical_accuracy', '기술 정확성'] as const;
const radarCriteria = [
  ['learning', '성장가능성'],
  ['consistency', '일관성'],
  ['problem_solving', '문제해결력'],
  ['logic', '논리성'],
  ['collaboration', '협업 및 팀워크'],
  ['adaptability', '대처능력'],
] as const;

type Criterion = typeof technicalCriterion | (typeof radarCriteria)[number];
type Evidence = { id: string; criterion: string; quote: string };

export type SkillAssessment = {
  key: Criterion[0];
  label: string;
  score: number | null;
  rationale: string;
  quotes: Evidence[];
};

type SkillResult =
  | { state: 'empty' | 'incomplete' }
  | { state: 'ready'; technical: SkillAssessment; skills: SkillAssessment[] };

function activeEvidence(records: unknown) {
  const evidence = new Map<string, Evidence>();
  if (!Array.isArray(records)) return evidence;

  for (const record of records) {
    if (
      isRecord(record) &&
      record.status === 'active' &&
      typeof record.id === 'string' &&
      typeof record.criterion === 'string' &&
      typeof record.quote === 'string' &&
      record.quote.trim()
    ) {
      evidence.set(record.id, { id: record.id, criterion: record.criterion, quote: record.quote });
    }
  }
  return evidence;
}

export function readSkillAnalysis(value: unknown): SkillResult {
  if (!isRecord(value)) return { state: 'empty' };
  if (value.status === 'partial' || value.status === 'failed') return { state: 'incomplete' };
  if (value.status !== undefined && value.status !== 'complete') return { state: 'empty' };

  const summary = value.criteria_summary;
  if (!isRecord(summary)) return { state: 'empty' };
  const knownCriteria = [technicalCriterion, ...radarCriteria];
  const rowFor = (key: Criterion[0]) => {
    const row = summary[key];
    return isRecord(row) && (row.criterion === undefined || row.criterion === key)
      ? row
      : undefined;
  };
  const evidence = activeEvidence(value.evidence);
  const hasAssessment = knownCriteria.some(([key]) => {
    const row = rowFor(key);
    if (!row) return false;
    return (
      (typeof row.assessment_status === 'string' && row.assessment_status.trim()) ||
      (typeof row.rationale === 'string' && row.rationale.trim()) ||
      (Array.isArray(row.evidence_ids) &&
        row.evidence_ids.some((id) => evidence.get(id)?.criterion === key))
    );
  });
  if (!hasAssessment) return { state: 'empty' };

  function assessment([key, label]: Criterion): SkillAssessment {
    const row = rowFor(key);
    const score = row?.score;
    const scored =
      row?.assessment_status === 'scored' &&
      typeof score === 'number' &&
      Number.isInteger(score) &&
      score >= 1 &&
      score <= 5;
    const ids = Array.isArray(row?.evidence_ids) ? row.evidence_ids : [];
    const quotes: Evidence[] = [];
    for (const id of new Set(ids)) {
      const record = evidence.get(id);
      if (record?.criterion === key) quotes.push(record);
    }
    return {
      key,
      label,
      score: scored ? score : null,
      rationale:
        typeof row?.rationale === 'string' && row.rationale.trim()
          ? row.rationale
          : '평가 사유 미제공',
      quotes,
    };
  }
  return {
    state: 'ready',
    technical: assessment(technicalCriterion),
    skills: radarCriteria.map(assessment),
  };
}

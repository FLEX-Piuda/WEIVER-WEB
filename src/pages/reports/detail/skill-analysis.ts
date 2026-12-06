import { isRecord } from '@/lib/is-record';
import { getSkillCriterionRows, type SkillCriterionKey } from '@/lib/report-analysis';

type Evidence = { id: string; criterion: string; quote: string };

export type SkillAssessment = {
  key: SkillCriterionKey;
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
      record.id.trim() &&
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
  const rows = getSkillCriterionRows(value);
  if (rows.length === 0) return { state: 'empty' };
  const evidence = activeEvidence(value.evidence);
  const hasAssessment = rows.some(
    ({ status, rationale, evidenceIds, key }) =>
      status !== null ||
      rationale !== null ||
      evidenceIds.some((id) => evidence.get(id)?.criterion === key),
  );
  if (!hasAssessment) return { state: 'empty' };

  const [technical, ...skills] = rows.map(
    ({ key, label, score, rationale, evidenceIds }): SkillAssessment => {
      const quotes: Evidence[] = [];
      for (const id of new Set(evidenceIds)) {
        const record = evidence.get(id);
        if (record?.criterion === key) quotes.push(record);
      }
      return {
        key,
        label,
        score,
        rationale: rationale ?? '평가 사유 미제공',
        quotes,
      };
    },
  );
  return { state: 'ready', technical, skills };
}

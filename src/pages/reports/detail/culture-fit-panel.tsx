import { Rocket } from 'lucide-react';

import { isRecord } from '@/lib/is-record';
import { getCultureFitStyle } from '@/lib/report-culture-style';

import type { ReportAnalysisPanelProps } from './analysis-body';
import { EvidenceDialog } from './analysis-shared';

const cultureAxes = [
  { key: 'openness_to_change', name: '자율·혁신', traits: ['자기방향', '자극', '쾌락'] },
  { key: 'self_enhancement', name: '성과·영향', traits: ['성취', '권력'] },
  { key: 'conservation', name: '안정·질서', traits: ['안전', '순응', '전통'] },
  { key: 'self_transcendence', name: '관계·공동체', traits: ['호의', '보편주의'] },
];

function readRatio(source: unknown, key: string) {
  const score = isRecord(source) ? source[key] : null;
  return typeof score === 'number' && score >= 0 && score <= 1 ? score : null;
}

function formatPercent(value: number | null) {
  return value === null ? '미제공' : Math.round(value * 100) + '%';
}

export function CultureFitPanel({ interviewSessionId, report }: ReportAnalysisPanelProps) {
  const analysis = report.culture_analysis;
  if (
    !isRecord(analysis) ||
    ![analysis.culture_axis, analysis.culture_axis_scores, analysis.extracted_culturefit].some(
      (part) => isRecord(part) && Object.keys(part).length > 0,
    )
  ) {
    return (
      <p
        role="status"
        className="border-border-light text-body2 text-text-secondary rounded-2xl border bg-white p-6"
      >
        이 회차의 컬처핏 분석이 없습니다.
      </p>
    );
  }

  const style = getCultureFitStyle(analysis);
  const axes = cultureAxes.map((axis) => ({
    ...axis,
    score: readRatio(analysis.culture_axis_scores, axis.key),
  }));
  const topAxes = axes
    .filter((axis): axis is typeof axis & { score: number } => axis.score !== null)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  return (
    <section key={interviewSessionId} className="text-text-primary min-w-0 space-y-6">
      <h2 className="sr-only">컬처핏 분석 결과</h2>
      <div className="border-border-light space-y-4 rounded-2xl border bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <p className="bg-bg-tertiary text-text-secondary text-caption inline-block rounded px-2 py-1 font-semibold">
              컬처핏 유형
            </p>
            <h3 className="text-h3">{style ?? '미제공'}</h3>
            {topAxes.length > 0 ? (
              <ul
                aria-label="상위 축"
                className="text-body2 text-text-secondary flex flex-wrap gap-x-4 gap-y-1"
              >
                {topAxes.map((axis) => (
                  <li key={axis.key}>
                    {axis.name} {formatPercent(axis.score)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-body2 text-text-secondary">상위 축 미제공</p>
            )}
          </div>
          <span
            aria-hidden="true"
            className="bg-primary-200 text-primary-700 grid size-12 shrink-0 place-items-center rounded-lg"
          >
            <Rocket className="size-7" />
          </span>
        </div>
        <p className="border-border-light bg-bg-secondary text-body2 text-text-secondary rounded-xl border p-4">
          유형 설명 미제공
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {axes.map((axis) => (
          <article
            key={axis.key}
            className="border-border-light flex min-w-0 flex-col gap-4 rounded-2xl border bg-white p-5 sm:p-6"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-body1 text-text-secondary font-semibold">{axis.name}</h3>
              <strong className="text-h3 tabular-nums">{formatPercent(axis.score)}</strong>
            </div>
            {axis.score !== null && (
              <div aria-hidden="true" className="bg-bg-tertiary h-2 overflow-hidden rounded-full">
                <div
                  className="bg-primary-700 h-full rounded-full"
                  style={{ width: formatPercent(axis.score) }}
                />
              </div>
            )}
            <dl className="flex flex-wrap gap-2">
              {axis.traits.map((trait) => (
                <div
                  key={trait}
                  className="border-border-light bg-bg-secondary min-w-16 rounded-md border px-3 py-2"
                >
                  <dt className="text-caption text-text-tertiary">{trait}</dt>
                  <dd className="text-body2 tabular-nums">
                    {formatPercent(readRatio(analysis.extracted_culturefit, trait))}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="mt-auto">
              <EvidenceDialog
                name={axis.name}
                emptyMessage="이 축에 연결된 답변 근거와 해설이 제공되지 않았습니다."
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

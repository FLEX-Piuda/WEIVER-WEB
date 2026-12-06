import {
  Activity,
  BadgeCheck,
  Blocks,
  BrainCircuit,
  ChartNoAxesCombined,
  Compass,
  Lightbulb,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';

import { cn } from '@/lib/utils';

import type { ReportAnalysisPanelProps } from './analysis-body';
import { EvidenceDialog } from './analysis-shared';
import { readSkillAnalysis, type SkillAssessment } from './skill-analysis';
import { SkillRadar } from './skill-radar';

const panelClass = 'rounded-2xl border border-border-light bg-bg-primary p-4 sm:p-6';
const emptyEvidence = '이 역량에 연결된 답변 근거가 없습니다.';
const accents = {
  learning: { icon: TrendingUp, text: 'text-teal-700', bar: 'bg-teal-500' },
  consistency: { icon: Activity, text: 'text-blue-700', bar: 'bg-blue-500' },
  problem_solving: { icon: Lightbulb, text: 'text-amber-700', bar: 'bg-amber-400' },
  logic: { icon: BrainCircuit, text: 'text-teal-700', bar: 'bg-teal-500' },
  collaboration: { icon: Users, text: 'text-primary-700', bar: 'bg-primary-500' },
  adaptability: { icon: ShieldCheck, text: 'text-primary-600', bar: 'bg-primary-400' },
  technical_accuracy: { icon: BadgeCheck, text: 'text-primary-700', bar: 'bg-primary-700' },
};

function ScoreBar({ score, color }: { score: number | null; color: string }) {
  if (score === null) return null;
  return (
    <div aria-hidden="true" className="bg-bg-tertiary h-2 overflow-hidden rounded-full">
      <div
        className={cn('h-full rounded-full', color)}
        style={{ width: `${(score / 5) * 100}%` }}
      />
    </div>
  );
}

function SkillCard({ skill }: { skill: SkillAssessment }) {
  const { icon: Icon, text, bar } = accents[skill.key];
  return (
    <article
      aria-label={skill.label}
      className={cn(panelClass, 'flex min-w-0 flex-col gap-3 wrap-anywhere')}
    >
      <header className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-body1 text-text-primary font-semibold">{skill.label}</h4>
          <p
            className={cn('text-h4 font-bold', skill.score === null ? 'text-text-tertiary' : text)}
          >
            {skill.score === null ? '미평가' : `${skill.score}/5점`}
          </p>
        </div>
        <Icon
          aria-hidden="true"
          className={cn('bg-bg-tertiary size-7 shrink-0 rounded-lg p-1', text)}
        />
      </header>
      <ScoreBar score={skill.score} color={bar} />
      <p className="text-body2 text-text-secondary flex-1">{skill.rationale}</p>
      <EvidenceDialog name={skill.label} quotes={skill.quotes} emptyMessage={emptyEvidence} />
    </article>
  );
}

export function SkillFitPanel({ interviewSessionId, report }: ReportAnalysisPanelProps) {
  const result = readSkillAnalysis(report.skill_analysis);
  return (
    <section key={interviewSessionId} className="text-text-primary min-w-0 space-y-4">
      <h2 className="text-h4 flex items-center gap-2">
        <ChartNoAxesCombined aria-hidden="true" className="size-5" />
        스킬핏 분석 결과
      </h2>
      {result.state === 'ready' ? (
        <>
          <div className={cn(panelClass, 'space-y-5')}>
            <dl className="grid items-stretch gap-3 sm:grid-cols-[auto_1fr_1fr]">
              <div className="border-primary-200 mx-auto flex size-24 flex-col items-center justify-center rounded-full border-[7px]">
                <dt className="text-caption text-text-secondary">매칭률</dt>
                <dd className="text-body1 font-bold">미제공</dd>
              </div>
              {[
                { label: 'AI 종합 평가', icon: BadgeCheck },
                { label: '보유 스킬 키워드', icon: Blocks },
              ].map(({ label, icon: Icon }) => (
                <div
                  key={label}
                  className="bg-bg-secondary border-border-light rounded-xl border p-4"
                >
                  <dt className="text-body2 flex items-center gap-2 font-semibold">
                    <Icon className="size-4" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="text-body2 text-text-tertiary mt-2">미제공</dd>
                </div>
              ))}
            </dl>
            <article
              aria-label={result.technical.label}
              className="border-border-light space-y-3 border-t pt-5 wrap-anywhere"
            >
              <h3 className="text-body1 font-semibold">{result.technical.label}</h3>
              <p className="text-h2 font-bold">
                {result.technical.score === null
                  ? '미평가'
                  : `Lv.${result.technical.score} · ${result.technical.score}/5점`}
              </p>
              <p className="text-body2 text-text-secondary">{result.technical.rationale}</p>
              <ScoreBar score={result.technical.score} color="bg-primary-700" />
              <EvidenceDialog
                name={result.technical.label}
                quotes={result.technical.quotes}
                emptyMessage={emptyEvidence}
              />
            </article>
          </div>
          <h3 className="text-h4 flex items-center gap-2 pt-3">
            <Compass aria-hidden="true" className="size-5" />
            AI 역량 분석
          </h3>
          <div className={panelClass}>
            <SkillRadar skills={result.skills} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {result.skills.map((skill) => (
              <SkillCard key={skill.key} skill={skill} />
            ))}
          </div>
        </>
      ) : (
        <p className={cn(panelClass, 'text-body2 text-text-secondary')}>
          {result.state === 'incomplete'
            ? '스킬핏 분석을 완료하지 못했습니다.'
            : '이 회차의 스킬핏 분석이 없습니다.'}
        </p>
      )}
    </section>
  );
}

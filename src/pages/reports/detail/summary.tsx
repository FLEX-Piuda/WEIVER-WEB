import { BriefcaseBusiness, Compass, Sparkles, UserRound } from 'lucide-react';

import { getReportReasons, getSkillFitScore } from '@/lib/report-analysis';
import { getCultureFitStyle } from '@/lib/report-culture-style';
import type { InterviewReport, ReportCareer, ReportProfile } from '@/lib/report-detail-api';
import { cn } from '@/lib/utils';

const emptyBox =
  'rounded-2xl border border-border-light bg-bg-secondary px-5 py-6 text-body2 text-text-secondary';

export function ReportProfileHeader({ profile }: { profile: ReportProfile | null }) {
  const name = profile?.name?.trim();
  const phone = profile?.phoneNumber?.trim();
  const email = profile?.email?.trim();
  const photo = profile?.photoUrl?.trim();

  return (
    <section aria-label="현재 프로필" className="flex min-w-0 items-center gap-4 sm:gap-6">
      <div className="bg-bg-tertiary text-icon-muted grid size-16 shrink-0 place-items-center overflow-hidden rounded-xl sm:size-[86px]">
        {photo ? (
          <img src={photo} alt="" width={86} height={86} className="size-full object-cover" />
        ) : (
          <UserRound aria-hidden="true" className="size-8" />
        )}
      </div>
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <p className="text-body3 text-text-tertiary">현재 프로필</p>
        <p className="text-h2 text-text-primary">
          {name || (phone || email || photo ? '이름 미제공' : '프로필 정보 미제공')}
        </p>
        {phone || email ? (
          <p className="text-body2 text-text-secondary flex flex-wrap items-center gap-x-2">
            {phone ? <span>{phone}</span> : null}
            {phone && email ? <span aria-hidden="true">·</span> : null}
            {email ? <span>{email}</span> : null}
          </p>
        ) : null}
      </div>
    </section>
  );
}

export function ReportSummary({ report }: { report: InterviewReport }) {
  const reasons = getReportReasons(report.skill_analysis);
  return (
    <section className="min-w-0 space-y-4">
      <h2 className="text-h4 text-text-primary flex items-center gap-2">
        <Sparkles aria-hidden="true" className="text-success size-5" />
        AI 요약
      </h2>
      {reasons.length ? (
        <dl className="divide-border-default/70 border-border-default bg-bg-tertiary grid divide-y rounded-2xl border px-5 sm:px-7">
          {reasons.map(({ label, rationale, unassessed }) => (
            <div
              key={label}
              className="grid gap-1.5 py-4 wrap-anywhere sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-5"
            >
              <dt className="text-body2 text-text-primary font-semibold">{label}</dt>
              <dd className="text-body2 text-text-secondary whitespace-pre-line">
                {rationale && unassessed ? (
                  <span className="bg-primary-200 text-caption text-primary-800 mr-2 inline-block rounded px-1.5 py-0.5">
                    미평가
                  </span>
                ) : null}
                {rationale || '사유 미제공'}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className={emptyBox}>평가 사유 미제공</p>
      )}
    </section>
  );
}

export function ReportScorePanel({ report }: { report: InterviewReport | null }) {
  const score = getSkillFitScore(report?.skill_analysis);
  const style = getCultureFitStyle(report?.culture_analysis);
  const metricBox =
    'mt-2 flex min-h-16 items-center rounded-lg border border-border-default bg-bg-tertiary px-3';

  return (
    <aside
      aria-label="선택 회차 평가 정보"
      className="border-border-light self-start rounded-2xl border bg-white p-5"
    >
      <dl className="text-body3 text-text-secondary grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-6">
        <div>
          <dt>스킬핏 점수</dt>
          <dd
            className={cn(
              metricBox,
              'justify-center',
              score === null ? 'text-body2' : 'text-h1 tabular-nums',
            )}
          >
            {score ?? '미제공'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt>컬처핏 스타일</dt>
          <dd className={cn(metricBox, 'text-body2 gap-2 wrap-anywhere')}>
            {style ? (
              <Compass
                aria-hidden="true"
                className="bg-primary-200 text-primary-700 box-content size-5 shrink-0 rounded-md p-1.5"
              />
            ) : null}
            {style ?? '미제공'}
          </dd>
        </div>
        <div className="col-span-2">
          <dt>기술스택 키워드</dt>
          <dd className="bg-bg-tertiary text-body3 mt-2 inline-block rounded-md px-2 py-1">
            미제공
          </dd>
        </div>
      </dl>
    </aside>
  );
}

export function ReportCareers({ careers }: { careers: ReportCareer[] | null }) {
  return (
    <section className="min-w-0">
      <h2 className="text-h4 text-text-primary">주요 커리어</h2>
      <p className="text-body3 text-text-secondary mt-1">
        이 공고의 현재 지원서 기준 · 면접 당시 경력 미제공
      </p>
      {careers?.length ? (
        <ol className="mt-5">
          {careers.map((career) => {
            const start = career.startDate?.trim().replaceAll('-', '.') || '미제공';
            const end =
              career.endDate?.trim().replaceAll('-', '.') ||
              (career.employmentStatus === 'EMPLOYED' ? '재직 중' : '미제공');
            return (
              <li
                key={career.experienceId}
                className="group relative grid grid-cols-[2rem_minmax(0,1fr)] gap-3 pb-5 last:pb-0 sm:gap-4"
              >
                <span
                  aria-hidden="true"
                  className="bg-primary-200 text-primary-600 group-first:bg-primary-700 relative grid size-8 place-items-center rounded-full group-first:text-white"
                >
                  <BriefcaseBusiness className="size-4" />
                </span>
                <span
                  aria-hidden="true"
                  className="bg-border-light absolute top-8 bottom-0 left-4 w-px group-last:hidden"
                />
                <div className="border-border-light min-w-0 rounded-2xl border bg-white p-4 wrap-anywhere sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                    <h3 className="text-body1 text-text-primary font-semibold">
                      {career.companyName?.trim() || '미제공'}
                    </h3>
                    <span className="bg-bg-tertiary text-body3 text-text-secondary rounded-full px-3 py-1 tabular-nums">
                      {start} – {end}
                    </span>
                  </div>
                  <p className="text-body2 text-primary-700 mt-1">
                    {career.position?.trim() || '미제공'}
                  </p>
                  <p className="border-border-light text-body2 text-text-secondary mt-4 border-t pt-4 whitespace-pre-line">
                    {career.duties?.trim() || '미제공'}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className={cn(emptyBox, 'mt-4')}>
          {careers ? '등록된 경력이 없어요' : '경력 정보 미제공'}
        </p>
      )}
    </section>
  );
}

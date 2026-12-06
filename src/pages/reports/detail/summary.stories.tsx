import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import type { InterviewReport, ReportCareer, ReportProfile } from '@/lib/report-detail-api';

import { type ReportTab, ReportSessionView } from './session-view';
import { ReportCareers, ReportProfileHeader } from './summary';

const profile: ReportProfile = {
  name: '윤서진',
  phoneNumber: '010-0000-0000',
  email: 'seojin@example.test',
  photoUrl: null,
};

const careers: ReportCareer[] = [
  {
    experienceId: 2,
    companyName: '느티나무 스튜디오',
    position: '서비스 기획자',
    startDate: '2024-03-01',
    endDate: null,
    employmentStatus: 'EMPLOYED',
    duties: '사용자 인터뷰를 바탕으로 예약 절차를 개선하고 완료율을 측정했습니다.',
  },
  {
    experienceId: 1,
    companyName: '여울 연구소',
    position: '서비스 운영 인턴',
    startDate: '2023-05-01',
    endDate: '2023-12-31',
    employmentStatus: null,
    duties: '반복되는 문의를 정리하고 동료들과 응대 가이드를 만들었습니다.',
  },
];

const report: InterviewReport = {
  skill_analysis: {
    overall_score: 77,
    criteria_summary: {
      technical_accuracy: {
        assessment_status: 'scored',
        rationale: '예약 완료율의 분모와 분자를 정확하게 설명했습니다.',
      },
      learning: {
        assessment_status: 'scored',
        rationale: '첫 실험에서 배운 점을 다음 가설에 반영했습니다.',
      },
      consistency: {
        assessment_status: 'scored',
        rationale: '문제 정의부터 결과 해석까지 같은 지표를 사용했습니다.',
      },
      problem_solving: {
        assessment_status: 'scored',
        rationale: '이탈이 잦은 단계를 찾아 개선 범위를 정했습니다.',
      },
      logic: { assessment_status: 'scored', rationale: '가설과 관찰 결과를 구분해 설명했습니다.' },
      collaboration: {
        assessment_status: 'scored',
        rationale: '개발팀과 일정 및 범위를 합의한 과정을 제시했습니다.',
      },
      adaptability: {
        assessment_status: 'scored',
        rationale: '일정 변경에 맞춰 실험 순서를 조정했습니다.',
      },
    },
  },
  culture_analysis: { culture_axis: { x_axis: -1, y_axis: 1 } },
};

function SummaryExample({
  report,
  profile,
  careers,
}: {
  report: InterviewReport | null;
  profile: ReportProfile | null;
  careers: ReportCareer[] | null;
}) {
  const [tab, setTab] = useState<ReportTab>('summary');
  return (
    <main aria-label="면접 회차 요약" className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-15">
      <ReportSessionView
        detail={{
          interviewSessionId: '23400000-0000-4000-8000-000000000001',
          postingPublicId: '23400000-0000-4000-8000-000000000010',
          startedAt: '2026-12-03T09:00:00',
          status: report ? 'REPORT_COMPLETED' : 'REPORT_REQUESTED',
          report,
        }}
        tab={tab}
        onTabChange={setTab}
        header={<ReportProfileHeader profile={profile} />}
        careers={<ReportCareers careers={careers} />}
      />
    </main>
  );
}

const meta = {
  title: 'Pages/Reports/SessionSummary',
  component: SummaryExample,
  parameters: { layout: 'fullscreen' },
  args: { report, profile, careers },
} satisfies Meta<typeof SummaryExample>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Populated: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('heading', { name: 'AI 요약' })).toBeVisible();
    await expect(
      canvas.getByText('예약 완료율의 분모와 분자를 정확하게 설명했습니다.'),
    ).toBeVisible();
    await expect(canvas.getAllByRole('listitem')).toHaveLength(2);
    const panel = within(canvas.getByRole('complementary', { name: '선택 회차 평가 정보' }));
    await expect(panel.getByText('77')).toBeVisible();
    await expect(panel.getByText('전략적 수호자')).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: '스킬핏' }));
    await expect(canvas.getByRole('tabpanel', { name: '스킬핏' })).toBeVisible();
    await expect(panel.getByText('77')).toBeVisible();
    await userEvent.click(canvas.getByRole('tab', { name: '요약' }));
    await expect(canvas.getByRole('heading', { name: '주요 커리어' })).toBeVisible();
  },
};

export const Partial: Story = {
  args: {
    report: {
      skill_analysis: {
        overall_score: 0,
        criteria_summary: {
          collaboration: {
            assessment_status: 'not_observed',
            rationale: '동료와 협업한 사례를 확인할 수 없었습니다.',
          },
        },
      },
    },
    careers: null,
    profile: { ...profile, email: null, phoneNumber: null },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('미평가')).toBeVisible();
    await expect(canvas.getAllByText('사유 미제공')).toHaveLength(6);
    await expect(canvas.getByText('경력 정보 미제공')).toBeVisible();
    await expect(within(canvas.getByRole('complementary')).getByText('0')).toBeVisible();
  },
};

export const Preparing: Story = {
  args: { report: null, careers: [], profile: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent(
      '이 회차의 리포트를 준비하고 있어요.',
    );
    await expect(canvas.getByText('등록된 경력이 없어요')).toBeVisible();
    await expect(within(canvas.getByRole('complementary')).getAllByText('미제공')).toHaveLength(3);
  },
};

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile1', isRotated: false } },
};

import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReportCareer } from '@/lib/report-detail-api';

import { SkillFitPanel } from './skill-fit-panel';
import { ReportCareers, ReportProfileHeader, ReportScorePanel, ReportSummary } from './summary';

afterEach(cleanup);

describe('회차 요약과 공통 평가 패널', () => {
  it('한 항목에만 사유가 있으면 미평가 상태와 그 사유를 묶고 나머지 여섯 항목도 표시한다', () => {
    render(
      <ReportSummary
        report={{
          skill_analysis: {
            criteria_summary: {
              technical_accuracy: {
                assessment_status: 'not_observed',
                rationale: '사용한 기술을 설명할 질문이 없었습니다.',
              },
            },
          },
        }}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'AI 요약' })).toBeVisible();
    const firstTerm = screen.getByText('기술 정확성', { selector: 'dt' });
    const definition = firstTerm.nextElementSibling;
    expect(definition).toHaveTextContent('미평가');
    expect(definition).toHaveTextContent('사용한 기술을 설명할 질문이 없었습니다.');
    expect(screen.getAllByText('사유 미제공')).toHaveLength(6);
  });

  it.each([
    ['다른 사유 없음', {}],
    [
      '다른 사유 있음',
      { logic: { assessment_status: 'scored', score: 4, rationale: '대안을 비교했습니다.' } },
    ],
  ])('사유가 없는 scored 0점 행은 스킬핏과 요약에서 모두 미평가로 표시한다 (%s)', (_, others) => {
    const report = {
      skill_analysis: {
        criteria_summary: {
          ...others,
          learning: { assessment_status: 'scored', score: 0 },
        },
      },
    };
    const { rerender } = render(<SkillFitPanel report={report} interviewSessionId="legacy" />);
    const card = within(screen.getByRole('article', { name: '성장가능성' }));
    expect(card.getByText('미평가')).toBeVisible();
    expect(card.getByText('평가 사유 미제공')).toBeVisible();

    rerender(<ReportSummary report={report} />);
    const definition = screen.getByText('성장가능성', { selector: 'dt' }).nextElementSibling;
    expect(definition).toHaveTextContent('미평가');
    expect(definition).toHaveTextContent('사유 미제공');
    expect(screen.getAllByText('미평가', { exact: true })).toHaveLength(1);
  });

  it.each([
    {},
    { skill_analysis: { criteria_summary: { learning: { score: 0 } } } },
    {
      skill_analysis: { criteria_summary: { learning: { assessment_status: 'scored', score: 4 } } },
    },
    { skill_analysis: { criteria_summary: { learning: { assessment_status: 'not_observed' } } } },
  ])('사유와 명시적인 무효 scored 행이 없으면 한 줄로 안내한다', (report) => {
    render(<ReportSummary report={report} />);
    expect(screen.getByText('평가 사유 미제공')).toBeVisible();
    expect(screen.queryByRole('term')).toBeNull();
  });

  it('0점과 경계 좌표를 표시하고 결과가 없어지면 같은 패널의 값을 모두 비운다', () => {
    const { rerender } = render(
      <ReportScorePanel
        report={{
          skill_analysis: { overall_score: 0 },
          culture_analysis: { culture_axis: { x_axis: 0, y_axis: 0 } },
        }}
      />,
    );
    const panel = within(screen.getByRole('complementary', { name: '선택 회차 평가 정보' }));
    expect(panel.getByText('0')).toBeVisible();
    expect(panel.getByText('공격적 혁신가')).toBeVisible();
    expect(panel.getByText('미제공')).toBeVisible();
    rerender(<ReportScorePanel report={null} />);
    expect(panel.getAllByText('미제공')).toHaveLength(3);
    expect(panel.queryByText('0')).toBeNull();
  });
});

describe('선택 공고 지원서의 주요 커리어', () => {
  const career: ReportCareer = {
    experienceId: 2,
    companyName: '바다연구소',
    position: '서비스 기획자',
    startDate: '2024-02-01',
    endDate: null,
    employmentStatus: 'EMPLOYED',
    duties: '예약 경험을 개선했습니다.',
  };

  it('서버 순서대로 표시하고 종료일 없는 경력은 상태에 따라 재직 중과 미제공을 구분한다', () => {
    render(
      <ReportCareers
        careers={[
          career,
          {
            ...career,
            experienceId: 1,
            companyName: '모래연구소',
            position: null,
            startDate: null,
            duties: null,
            employmentStatus: null,
          },
        ]}
      />,
    );

    expect(screen.getByText(/이 공고의 현재 지원서 기준/)).toHaveTextContent(
      '면접 당시 경력 미제공',
    );
    const [first, second] = screen.getAllByRole('listitem');
    expect(within(first).getByRole('heading', { name: '바다연구소' })).toBeVisible();
    expect(first).toHaveTextContent('서비스 기획자');
    expect(first).toHaveTextContent('2024.02.01 – 재직 중');
    expect(first).toHaveTextContent('예약 경험을 개선했습니다.');
    expect(within(second).getByRole('heading', { name: '모래연구소' })).toBeVisible();
    expect(second).toHaveTextContent('미제공 – 미제공');
    expect(within(second).getAllByText('미제공')).toHaveLength(2);
  });

  it('종료일이 있으면 날짜를 우선해서 표시한다', () => {
    render(<ReportCareers careers={[{ ...career, endDate: '2026-03-31' }]} />);
    expect(screen.getByRole('listitem')).toHaveTextContent('2024.02.01 – 2026.03.31');
    expect(screen.queryByText(/재직 중/)).toBeNull();
  });

  it('지원서에 등록된 경력이 없는 경우와 자료 자체가 없는 경우를 구분한다', () => {
    const { rerender } = render(<ReportCareers careers={[]} />);
    expect(screen.getByText('등록된 경력이 없어요')).toBeVisible();
    rerender(<ReportCareers careers={null} />);
    expect(screen.getByText('경력 정보 미제공')).toBeVisible();
  });
});

describe('현재 프로필', () => {
  it('제공된 연락처만 표시하며 모든 프로필이 빠지면 한 줄로 안내한다', () => {
    const { rerender } = render(
      <ReportProfileHeader
        profile={{ name: '한가람', phoneNumber: null, email: 'garam@example.test', photoUrl: null }}
      />,
    );
    const profile = within(screen.getByRole('region', { name: '현재 프로필' }));
    expect(profile.getByText('한가람')).toBeVisible();
    expect(profile.getByText('garam@example.test')).toBeVisible();
    expect(profile.queryByRole('img')).toBeNull();
    expect(profile.queryByText('미제공')).toBeNull();
    rerender(<ReportProfileHeader profile={null} />);
    expect(profile.getByText('프로필 정보 미제공')).toBeVisible();
    expect(profile.queryByText('garam@example.test')).toBeNull();
  });

  it('사진이 있으면 표시하고 전화와 이메일을 별도 텍스트로 읽을 수 있다', () => {
    const { container } = render(
      <ReportProfileHeader
        profile={{
          name: '한가람',
          phoneNumber: '010-0000-0000',
          email: 'garam@example.test',
          photoUrl: '/example-photo.png',
        }}
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute('src', '/example-photo.png');
    expect(screen.getByText('010-0000-0000')).toBeVisible();
    expect(screen.getByText('garam@example.test')).toBeVisible();
  });
});

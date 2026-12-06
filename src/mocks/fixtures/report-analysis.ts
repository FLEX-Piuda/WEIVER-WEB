const repeatedAnswer = '다음 배포에서 입력 단계를 바꾸고 효과를 다시 확인했습니다.';

type Observation = {
  score: number | null;
  rationale: string;
  quotes: string[];
};

function skillAnalysis(observations: Record<string, Observation>) {
  const evidence = Object.entries(observations).flatMap(([criterion, { quotes }]) =>
    quotes.map((quote, i) => ({
      id: `${criterion}-${i + 1}`,
      criterion,
      turn_id: i + 1,
      quote,
      status: 'active',
    })),
  );
  const criteria_summary = Object.fromEntries(
    Object.entries(observations).map(([criterion, { score, rationale }]) => [
      criterion,
      {
        criterion,
        assessment_status: score === null ? 'not_observed' : 'scored',
        score,
        rationale,
        evidence_ids: evidence
          .filter((entry) => entry.criterion === criterion)
          .map((entry) => entry.id),
        context_evidence_ids: [],
      },
    ]),
  );
  return { status: 'complete', overall_score: null, criteria_summary, evidence };
}

function scored(score: number, rationale: string, ...quotes: string[]): Observation {
  return { score, rationale, quotes };
}

export const reportAnalysisA = {
  skill_analysis: skillAnalysis({
    technical_accuracy: scored(
      4,
      '캐시와 재검증 절차를 구분했습니다.',
      'ETag로 캐시를 재검증합니다.',
    ),
    learning: scored(4, '실험 결과를 다음 작업에 반영했습니다.', repeatedAnswer, repeatedAnswer),
    consistency: scored(
      3,
      '두 사례에서 같은 판단 기준을 적용했습니다.',
      '같은 기준으로 작업을 골랐습니다.',
    ),
    problem_solving: scored(
      4,
      '문제가 발생한 구간을 나눠 원인을 찾았습니다.',
      '단계별 이탈을 측정했습니다.',
    ),
    logic: { score: null, rationale: '판단 근거를 관찰할 답변이 없었습니다.', quotes: [] },
    collaboration: scored(
      5,
      '팀과 관찰 결과를 공유했습니다.',
      '디자이너와 같은 영상을 검토했습니다.',
    ),
    adaptability: scored(
      3,
      '일정이 바뀐 뒤 우선순위를 조정했습니다.',
      '먼저 고칠 부분을 다시 정했습니다.',
    ),
  }),
  culture_analysis: {
    culture_axis: { x_axis: 0.46, y_axis: 0.15 },
    culture_axis_scores: {
      openness_to_change: 0.84,
      self_enhancement: 0.76,
      conservation: 0.38,
      self_transcendence: 0.61,
    },
    extracted_culturefit: {
      자기방향: 0.88,
      자극: 0.79,
      쾌락: 0.85,
      성취: 0.82,
      권력: 0.7,
      안전: 0.46,
      순응: 0.36,
      전통: 0.32,
      호의: 0.67,
      보편주의: 0.55,
    },
  },
};

export const reportAnalysisB = {
  skill_analysis: skillAnalysis({
    technical_accuracy: scored(
      5,
      '성능 기록에서 병목 원인을 분리했습니다.',
      '메인 스레드 점유 시간을 확인했습니다.',
    ),
    learning: scored(
      5,
      '피드백을 검증할 새 실험을 설계했습니다.',
      '코드 리뷰에서 받은 피드백으로 측정 기준을 바꾸고 결과를 비교했습니다.',
    ),
    consistency: scored(
      4,
      '공유한 원칙을 일관되게 적용했습니다.',
      '지난 배포 때와 같은 기준을 적용했습니다.',
    ),
    problem_solving: scored(
      5,
      '지연 구간을 측정해 대상을 좁혔습니다.',
      '느린 요청을 찾아냈습니다.',
    ),
    logic: scored(4, '대안과 선택 근거를 설명했습니다.', '두 대안의 응답 시간을 비교했습니다.'),
    collaboration: scored(
      3,
      '동료의 지표를 함께 검토했습니다.',
      '동료가 제안한 지표를 확인했습니다.',
    ),
    adaptability: scored(4, '예상 밖 트래픽에 대응했습니다.', '요청을 분산했습니다.'),
  }),
  culture_analysis: {
    culture_axis: { x_axis: 0.12 },
    culture_axis_scores: { self_enhancement: 0.58, conservation: 0, self_transcendence: 0.72 },
    extracted_culturefit: { 자극: 0.67, 성취: 0.58, 안전: 0, 호의: 0.78, 보편주의: 0.66 },
  },
};

export const legacyReportAnalysis = {
  skill_analysis: {
    overall_score: 77,
    criteria_summary: {
      technical_accuracy: {
        assessment_status: 'scored',
        score: 4,
        rationale: '두 가지 접근법의 응답 시간을 측정하고 결과를 비교했습니다.',
      },
      learning: {
        assessment_status: 'scored',
        score: 4,
        rationale: '첫 구현의 한계를 짚고 다음 실험에서 확인할 변수를 제안했습니다.',
      },
      consistency: {
        assessment_status: 'scored',
        score: 3,
        rationale: '처음 제시한 성능 지표를 사례 전반에 일관되게 적용했습니다.',
      },
      problem_solving: {
        assessment_status: 'scored',
        score: 4,
        rationale: '느린 요청을 분리해 병목 구간부터 개선했습니다.',
      },
      logic: {
        assessment_status: 'scored',
        score: 4,
        rationale: '가설과 측정 결과를 구분해 변경 이유를 설명했습니다.',
      },
      collaboration: {
        assessment_status: 'scored',
        score: 3,
        rationale: '팀원과 성공 기준을 먼저 합의한 경험을 설명했습니다.',
      },
      adaptability: {
        assessment_status: 'not_observed',
        score: null,
        rationale: '계획이 바뀐 상황에 대한 답변이 없어 평가하기 어려워요.',
      },
    },
  },
  culture_analysis: { culture_axis: { x_axis: -0.2, y_axis: 0.1 } },
};

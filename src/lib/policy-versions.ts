export type PolicyKind = 'terms' | 'privacy';

type PolicySectionKey = 'serviceTerms' | 'individualTerms' | 'privacyPolicy';

export interface PolicyVersion {
  readonly id: string;
  readonly announcedOn: string | null;
  readonly effectiveOn: string | null;
  readonly sections: readonly {
    readonly key: PolicySectionKey;
    readonly title: string;
    readonly content: string;
  }[];
}

// 'initial'은 공고일·시행일을 알 수 없는 기존 공개본이다. 개정 시 기존 본문을 보존하고 확정본을 추가한다.
const policyVersions: Record<PolicyKind, readonly PolicyVersion[]> = {
  terms: [
    {
      id: 'initial',
      announcedOn: null,
      effectiveOn: null,
      sections: [
        {
          key: 'serviceTerms',
          title: '서비스 이용약관',
          content: `제1조 (목적)
본 약관은 (주)피우다(이하 "회사")가 제공하는 AI 기반 채용 매칭 서비스(이하 "서비스")의 이용과 관련하여 회사와 회원 간의 권리, 의무 및 책임사항을 규정함을 목적으로 합니다.

제2조 (용어 정의)
1. "회원"이란 본 약관에 동의하고 서비스를 이용하는 기업 회원 및 지원자 회원을 말합니다.
2. "AI 분석"이란 회원이 제공한 정보(이력서, 자소서, 면접 응답 등)를 기반으로 회사의 알고리즘이 분석·요약·추천하는 기능을 의미합니다.
3. "콘텐츠"란 회원이 서비스 내에 입력·업로드한 모든 텍스트, 파일, 영상, 음성 데이터를 말합니다.

제3조 (서비스의 성격)
회사가 제공하는 AI 분석 결과는 채용 의사결정을 보조하는 참고 자료이며, 최종 판단과 책임은 이를 활용하는 회원에게 있습니다.

제4조 (회원의 의무)
회원은 다음 행위를 하여서는 안 됩니다.
허위 정보 입력
타인의 개인정보 무단 사용
서비스 결과의 무단 복제 또는 외부 공개
서비스를 이용한 차별적 채용 행위`,
        },
        {
          key: 'individualTerms',
          title: '개인회원 이용약관',
          content: `제1조 (지원자 회원의 책임)
지원자 회원은 정확한 정보를 입력해야 하며,
허위 정보 입력으로 인한 불이익은 지원자 본인에게 있습니다.

제2조 (AI 분석 결과의 활용)
AI 분석 결과는 참고 자료이며,
최종 채용 여부는 기업의 판단에 따릅니다.`,
        },
      ],
    },
  ],
  privacy: [
    {
      id: 'initial',
      announcedOn: null,
      effectiveOn: null,
      sections: [
        {
          key: 'privacyPolicy',
          title: '개인정보 처리방침',
          content: `수집 항목
• 공통: 이메일, 비밀번호, 이름
• 기업: 기업명, 담당자 정보, 기업 문화 및 채용 정보
• 지원자: 이력서, 자소서, 면접 응답(영상·음성 포함)

이용 목적
회원 관리
AI 분석 및 매칭
서비스 개선 및 품질 고도화`,
        },
      ],
    },
  ],
};

const seoulDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function selectPublishedPolicyVersions(
  versions: readonly PolicyVersion[],
  now: Date,
): readonly PolicyVersion[] {
  const today = seoulDate.format(now);
  return versions
    .filter(({ id, effectiveOn }) =>
      effectiveOn === null ? id === 'initial' : effectiveOn <= today,
    )
    .sort((a, b) => (b.effectiveOn ?? '').localeCompare(a.effectiveOn ?? ''));
}

export function getPublishedPolicyVersions(kind: PolicyKind, now = new Date()) {
  return selectPublishedPolicyVersions(policyVersions[kind], now);
}

import type { IndividualTermsData } from '@/schemas/signup';

import { getPublishedPolicyVersions, type PolicyVersion } from './policy-versions';

export interface TermItem {
  key: keyof IndividualTermsData;
  versionId?: string;
  title: string;
  required: boolean;
  content: string;
  agreeLabel: string;
}

const MARKETING_CONSENT: TermItem = {
  key: 'marketingConsent',
  title: '마케팅 정보 수신동의 (선택)',
  required: false,
  agreeLabel: '마케팅 정보 수신동의를 읽고 동의합니다.',
  content: `제1조 (목적)
본 동의서는 (주)피우다(이하 "회사")가 제공하는 서비스와 관련하여
신규 기능 안내, 서비스 업데이트, 이벤트 및 프로모션 정보 등을
회원에게 제공하기 위한 마케팅 정보 수신에 대한 동의를 받기 위함입니다.

제2조 (수신 정보의 내용)
회사가 회원에게 제공하는 마케팅 정보의 내용은 다음과 같습니다.
서비스 신규 기능 및 개선 사항 안내
AI 채용 서비스 관련 업데이트 및 활용 가이드
이벤트, 프로모션, 설문조사 안내
채용 및 HR 트렌드 콘텐츠, 서비스 활용 사례 안내`,
};

function signupPolicy(
  version: PolicyVersion,
  key: PolicyVersion['sections'][number]['key'],
  agreeLabel: string,
): TermItem {
  const section = version.sections.find((item) => item.key === key);
  if (!section) throw new Error(`가입에 필요한 약관 항목을 찾을 수 없습니다: ${key}`);
  return { ...section, versionId: version.id, required: true, agreeLabel };
}

export function getIndividualTerms(now = new Date()): TermItem[] {
  const [terms] = getPublishedPolicyVersions('terms', now);
  const [privacy] = getPublishedPolicyVersions('privacy', now);
  return [
    signupPolicy(terms, 'serviceTerms', '서비스 이용약관을 읽고 동의합니다.'),
    signupPolicy(privacy, 'privacyPolicy', '개인정보 처리방침을 읽고 동의합니다.'),
    signupPolicy(terms, 'individualTerms', '개인회원 이용약관을 읽고 동의합니다.'),
    {
      key: 'aiAnalysisConsent',
      title: 'AI 분석 동의',
      required: true,
      agreeLabel: 'AI 분석에 동의합니다.',
      content: `회사는 지원자가 입력한 이력서, 자기소개서, 포트폴리오 등의 정보를 바탕으로 AI 분석을 제공할 수 있습니다.

AI 분석 결과는 채용 의사결정을 보조하는 참고 자료이며,
최종 판단은 기업과 지원자의 선택에 따릅니다.`,
    },
    {
      key: 'sensitiveDataConsent',
      title: '민감정보 처리 동의',
      required: true,
      agreeLabel: '민감정보 처리에 동의합니다.',
      content: `지원자가 직접 입력하거나 업로드한 자료에 민감정보가 포함될 수 있습니다.

회사는 서비스 제공에 필요한 범위에서만 해당 정보를 처리하며,
지원자는 민감정보가 포함되지 않도록 제출 자료를 확인할 책임이 있습니다.`,
    },
    MARKETING_CONSENT,
  ];
}

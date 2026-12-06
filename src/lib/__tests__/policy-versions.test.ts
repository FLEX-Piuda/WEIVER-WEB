import { describe, expect, it } from 'vitest';

import {
  getPublishedPolicyVersions,
  selectPublishedPolicyVersions,
  type PolicyVersion,
} from '../policy-versions';
import { getIndividualTerms } from '../signup-terms';

describe('시행 중인 정책 버전', () => {
  const initial: PolicyVersion = {
    id: 'initial',
    announcedOn: null,
    effectiveOn: null,
    sections: [],
  };
  const first = { ...initial, id: 'first', effectiveOn: '2026-01-01' };
  const next = { ...initial, id: 'next', announcedOn: '2026-02-01', effectiveOn: '2026-02-15' };
  const versions = [first, initial, next];

  it('시행일이 없는 개정 초안은 공개 목록에서 제외한다', () => {
    const undated = { ...initial, id: 'undated-revision' };
    expect(selectPublishedPolicyVersions([undated, initial], new Date('2026-02-01'))).toEqual([
      initial,
    ]);
  });

  it('서울 기준 시행일 전까지는 미리 공고한 개정본을 공개 목록에 넣지 않는다', () => {
    expect(selectPublishedPolicyVersions(versions, new Date('2026-02-14T14:59:59Z'))).toEqual([
      first,
      initial,
    ]);
  });

  it('서울 기준 시행일 자정부터 새 버전과 지나간 시행본을 최신순으로 반환한다', () => {
    expect(selectPublishedPolicyVersions(versions, new Date('2026-02-14T15:00:00Z'))).toEqual([
      next,
      first,
      initial,
    ]);
    expect(versions).toEqual([first, initial, next]);
  });

  it('가입 시 두 정책의 현재 본문을 표시하고 기존 동의 항목과 순서를 유지한다', () => {
    const agreements = getIndividualTerms();
    expect(agreements.map(({ key, required }) => [key, required])).toEqual([
      ['serviceTerms', true],
      ['privacyPolicy', true],
      ['individualTerms', true],
      ['aiAnalysisConsent', true],
      ['sensitiveDataConsent', true],
      ['marketingConsent', false],
    ]);
    for (const kind of ['terms', 'privacy'] as const) {
      for (const section of getPublishedPolicyVersions(kind)[0].sections) {
        expect(agreements.find(({ key }) => key === section.key)).toMatchObject(section);
      }
    }
  });
});

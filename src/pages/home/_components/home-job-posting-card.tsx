import { JobPostingCard } from '@/components/common/job-posting-card';

import type { HomeJobPosting } from '../_types/home';

type HomeJobPostingCardProps = {
  posting: HomeJobPosting;
  onContinue?: (id: string) => void;
};

export function HomeJobPostingCard({ posting, onContinue }: HomeJobPostingCardProps) {
  const completed = posting.documents.filter((document) => document.status === 'complete').length;

  return (
    <JobPostingCard
      companyName={posting.companyName}
      positionName={posting.positionName}
      headingAs="h3"
      rows={[
        {
          label: '지원서류',
          value: posting.documents.length
            ? `${completed}/${posting.documents.length} 준비 완료`
            : '등록된 서류 없음',
        },
        { label: 'AI 모의면접', value: `${posting.interviewCount.toLocaleString('ko-KR')}회 진행` },
      ]}
      actionLabel="이어서 준비하기"
      onAction={onContinue && (() => onContinue(posting.id))}
    />
  );
}

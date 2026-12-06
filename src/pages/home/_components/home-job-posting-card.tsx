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
      interviewCount={posting.interviewCount}
      additionalRows={[
        {
          label: '지원서류',
          value: posting.documents.length
            ? `${completed}/${posting.documents.length} 준비 완료`
            : '등록된 서류 없음',
        },
      ]}
      actionLabel="이어서 준비하기"
      onAction={onContinue && (() => onContinue(posting.id))}
    />
  );
}

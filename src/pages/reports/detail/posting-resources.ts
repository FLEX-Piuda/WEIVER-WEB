import { loadReportCareers, loadReportPosting, loadReportProfile } from '@/lib/report-detail-api';
import { loadPostingInterviews, type PostingReport } from '@/lib/reports-api';

/** 상세 화면을 떠날 때까지 확인된 공고의 성공 응답만 재사용한다. */
function reuseResult<T>(load: (signal?: AbortSignal) => Promise<T>, initial?: T) {
  let result = initial;
  return async (signal?: AbortSignal) => {
    if (result !== undefined) return result;
    const data = await load(signal);
    if (!signal?.aborted) result = data;
    return data;
  };
}

function postingResources(id: string, card?: PostingReport) {
  return {
    id,
    posting: reuseResult(
      (signal) => loadReportPosting(id, signal),
      card && { companyName: card.companyName, positionName: card.positionName },
    ),
    sessions: reuseResult((signal) => loadPostingInterviews(id, signal), card?.sessions),
    profile: reuseResult(loadReportProfile),
    careers: reuseResult((signal) => loadReportCareers(id, signal)),
  };
}

export type PostingResources = ReturnType<typeof postingResources>;

export function createPostingLookup(card?: PostingReport | null) {
  let current: PostingResources | null = null;
  return (id: string | null) => {
    if (id === null) {
      current = null;
    } else if (current?.id !== id) {
      current = postingResources(id, card?.postingPublicId === id ? card : undefined);
    }
    card = undefined;
    return current;
  };
}

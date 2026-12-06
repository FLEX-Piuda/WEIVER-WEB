export const REPORTS_PATH = '/reports';

export const REPORT_DETAIL_PATH = `${REPORTS_PATH}/:interviewSessionId`;
export function reportDetailPath(interviewSessionId: string) {
  return `${REPORTS_PATH}/${encodeURIComponent(interviewSessionId)}`;
}

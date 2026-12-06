import { expect, test } from '@playwright/test';

import { reportAnalysisA, reportAnalysisB } from '../src/mocks/fixtures/report-analysis';
import {
  fulfillData,
  latestApi,
  latestDetail,
  latestUrl,
  mockReportSessions,
  previousApi,
  previousDetail,
} from './mocks/report-session';

test('근거 창을 연 채 다른 회차로 돌아가면 응답 대기 중에도 이전 인용을 지운다', async ({
  page,
}) => {
  await mockReportSessions(page);
  await page.route(`**${previousApi}`, (route) =>
    fulfillData(route, { ...previousDetail, report: reportAnalysisA }),
  );
  await page.goto(latestUrl);
  await page.getByRole('combobox', { name: '면접 회차' }).click();
  await page.getByRole('option', { name: /1회차/ }).click();
  await page.getByRole('tab', { name: '스킬핏' }).click();

  const trigger = page.getByRole('button', { name: '기술 정확성 AI 스크립트 확인하기' });
  const dialog = page.getByRole('dialog', { name: '기술 정확성 답변 근거' });
  const oldQuote = page.getByText('ETag로 캐시를 재검증합니다.', { exact: true });
  await trigger.click();
  await expect(dialog).toBeVisible();
  await expect(oldQuote).toBeVisible();

  const gate = Promise.withResolvers<void>();
  await page.route(`**${latestApi}`, async (route) => {
    await gate.promise;
    await fulfillData(route, { ...latestDetail, report: reportAnalysisB });
  });
  try {
    await Promise.all([page.waitForRequest(`**${latestApi}`), page.goBack()]);
    await expect(page.getByText('선택한 회차의 리포트를 불러오고 있어요.')).toBeVisible();
    await expect(dialog).toHaveCount(0);
    await expect(oldQuote).toHaveCount(0);
  } finally {
    gate.resolve();
  }

  await trigger.click();
  await expect(dialog).toContainText('메인 스레드 점유 시간을 확인했습니다.');
  await expect(oldQuote).toHaveCount(0);
});

import { expect, test } from '@playwright/test';

test('공고 리포트의 같은 회차에서 요약과 분석 탭을 읽고, 뒤로 가면 열린 근거를 지운다', async ({
  page,
}) => {
  await page.addInitScript(() => sessionStorage.setItem('weiver.auth.role', 'APPLICANT'));
  const detailRequests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (request.method() === 'GET' && /^\/api\/interviews\/[\w-]+$/.test(path)) {
      detailRequests.push(path);
    }
  });
  await page.goto('/reports');
  await page.getByRole('button', { name: '바다데이터 데이터 엔지니어 리포트 확인하기' }).click();
  await expect(page.getByRole('tab', { name: '요약', selected: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'AI 요약' })).toBeVisible();
  await expect(page.getByText('피드백을 검증할 새 실험을 설계했습니다.')).toBeVisible();
  const scorePanel = page.getByRole('complementary', { name: '선택 회차 평가 정보' });
  await expect(scorePanel.getByText('미제공', { exact: true })).toHaveCount(3);
  const latest = new URL(page.url()).pathname;
  const select = page.getByRole('combobox', { name: /회차/ });
  await page.getByRole('tab', { name: '스킬핏' }).click();
  await expect(page.getByText('Lv.5', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: '성장가능성 AI 스크립트 확인하기' }).click();
  await expect(page.getByRole('dialog')).toContainText('측정 기준');
  await page.keyboard.press('Escape');
  await page.getByRole('tab', { name: '컬처핏' }).click();
  await expect(
    page.getByRole('article').filter({ has: page.getByRole('heading', { name: '안정·질서' }) }),
  ).toContainText('0%');
  expect(detailRequests).toEqual([`/api/interviews/${latest.split('/').at(-1)}`]);

  await select.click();
  await page.getByRole('option', { name: /1회차/ }).click();
  await expect(page).not.toHaveURL(new RegExp(latest + '$'));
  await expect(page.getByText('자율·혁신 84%', { exact: true })).toBeVisible();
  await expect(scorePanel.getByText('공격적 혁신가')).toBeVisible();
  await page.getByRole('tab', { name: '스킬핏' }).click();
  await page.getByRole('button', { name: '성장가능성 AI 스크립트 확인하기' }).click();
  const dialog = page.getByRole('dialog');
  await expect(
    dialog.getByText('다음 배포에서 입력 단계를 바꾸고 효과를 다시 확인했습니다.', { exact: true }),
  ).toHaveCount(2);
  expect(detailRequests).toHaveLength(2);

  await page.goBack();
  await expect(page).toHaveURL(new RegExp(latest + '$'));
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('Lv.5', { exact: false }).first()).toBeVisible();
});

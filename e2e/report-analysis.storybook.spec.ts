import { expect, type Page, test } from '@playwright/test';

const skillStory = '/iframe.html?id=reports-skillfitpanel--default&viewMode=story';
const cultureStory = '/iframe.html?id=reports-culturefitpanel--default&viewMode=story';
const missingCultureStory =
  '/iframe.html?id=reports-culturefitpanel--missing-values&viewMode=story';

function card(page: Page, name: string) {
  return page
    .getByRole('article')
    .or(page.getByRole('region'))
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
}

test('스킬핏은 역량 점수를 5점 척도로 표시하고 미평가를 구분한다', async ({ page }) => {
  await page.goto(skillStory);
  await expect(page.getByRole('heading', { name: '기술 정확성' })).toBeVisible();
  await expect(card(page, '성장가능성').getByText('4/5점', { exact: true })).toBeVisible();
  await expect(card(page, '논리성').getByText('미평가', { exact: true })).toBeVisible();
});

test('선택한 역량의 서로 다른 두 답변 인용을 읽고 키보드로 닫을 수 있다', async ({ page }) => {
  await page.goto(skillStory);
  const trigger = page.getByRole('button', { name: /성장가능성.*AI 스크립트 확인하기/ });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: '성장가능성 답변 근거' });
  const repeatedQuote = '다음 배포에서 입력 단계를 바꾸고 효과를 다시 확인했습니다.';
  await expect(dialog.getByText(repeatedQuote, { exact: true })).toHaveCount(2);
  await expect(dialog.getByRole('blockquote')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  const emptyTrigger = page.getByRole('button', { name: /논리성.*AI 스크립트 확인하기/ });
  await emptyTrigger.click();
  const emptyDialog = page.getByRole('dialog', { name: '논리성 답변 근거' });
  await expect(emptyDialog.getByText('이 역량에 연결된 답변 근거가 없습니다.')).toBeVisible();
  await emptyDialog.getByRole('button', { name: '닫기', exact: true }).click();
  await expect(emptyTrigger).toBeFocused();
});

test('컬처핏 유형과 축 점수를 표시하고 문화 발화가 없는 회차를 안내한다', async ({ page }) => {
  await page.goto(cultureStory);
  await expect(page.getByText('공격적 혁신가', { exact: true })).toBeVisible();
  await expect(card(page, '자율·혁신').getByText('84%', { exact: true })).toBeVisible();
  const trigger = page.getByRole('button', { name: /자율·혁신.*AI 스크립트 확인하기/ });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: '자율·혁신 답변 근거' });
  await expect(
    dialog.getByText('이 축에 연결된 답변 근거와 해설이 제공되지 않았습니다.'),
  ).toBeVisible();
  await dialog.getByRole('button', { name: '닫기', exact: true }).click();
  await expect(trigger).toBeFocused();
});

test('좁은 화면에서도 컬처핏의 명시적 0과 누락이 구별된다', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(missingCultureStory);
  const stability = card(page, '안정·질서');
  await expect(stability.getByText('0%', { exact: true }).first()).toBeVisible();
  await expect(stability.getByText('안전', { exact: true })).toBeVisible();
  await expect(card(page, '자율·혁신').getByText('미제공', { exact: true }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

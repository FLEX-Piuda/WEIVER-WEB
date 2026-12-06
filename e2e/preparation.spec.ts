import { mockHomeApis } from './mocks/home-api';
import { mockReportApis, reportPostings } from './mocks/report-api';
import { expect, test, type Page } from '@playwright/test';

const posting = {
  id: 'posting-1',
  companyName: '위버',
  positionName: '프론트엔드 개발자',
  sourceUrl: '',
  content: 'React 서비스 개발',
};
const education = {
  level: '대학교 (4년제)',
  school: '위버대학교',
  major: '컴퓨터공학',
  grade: '4.1',
  gradeScale: '4.5',
  startMonth: '2020.03',
  endMonth: '2024.02',
  status: '졸업',
};
const masterResume = { education: [education], career: [], certifications: [], awards: [] };

async function mockMember(page: Page, withMaster = false, withPosting = true) {
  await mockHomeApis(page, withMaster ? masterResume : null);
  await page.addInitScript(
    ({ master, postings }) => {
      sessionStorage.setItem('weiver.auth.role', 'APPLICANT');
      if (!sessionStorage.getItem('weiver.preparation.drafts')) {
        sessionStorage.setItem(
          'weiver.preparation.drafts',
          JSON.stringify({
            version: 1,
            state: { postings, masterResume: master, resumes: {}, coverLetters: {} },
          }),
        );
      }
    },
    { master: withMaster ? masterResume : undefined, postings: withPosting ? [posting] : [] },
  );
  await page.route('**/api/auth/csrf', (route) =>
    route.fulfill({ json: { data: { csrfToken: 'mock-csrf' } } }),
  );
  await page.route('**/api/auth/reissue', (route) =>
    route.fulfill({ json: { data: { accessToken: 'mock-token' } } }),
  );
  await page.route('**/api/applicants', (route) =>
    route.fulfill({ json: { data: { ApplicantDTO: { name: '김위버' } } } }),
  );
}

async function registerPosting(page: Page, companyName = '새 공고') {
  await page.getByLabel('회사명 *', { exact: true }).fill(companyName);
  await page.getByLabel('포지션명 *', { exact: true }).fill('프론트엔드 개발자');
  await page
    .getByRole('textbox', { name: '채용 공고 내용 *', exact: true })
    .fill('React 서비스 개발');
  await page.getByRole('button', { name: '공고 등록하기' }).click();
  await expect(page).toHaveURL(/\/preparation\/[^/]+$/);
  return new URL(page.url()).pathname;
}

test('등록된 공고가 없으면 빈 리포트를 표시하고 회차를 조회하지 않는다', async ({ page }) => {
  await mockMember(page);
  const requests = await mockReportApis(page, []);
  await page.goto('/reports');
  await expect(page.getByText('아직 확인할 역량 리포트가 없어요.')).toBeVisible();
  expect(requests).toEqual(['/api/job-postings']);
});

test('홈에서 역량 리포트로 이동하고 새로고침해도 선택한 탭을 유지한다', async ({ page }) => {
  await mockMember(page);
  await mockReportApis(page);
  await page.goto('/home');
  const nav = page.getByRole('navigation', { name: '주 메뉴' });
  await expect(nav.getByRole('link')).toHaveText(['홈', '지원준비', '역량 리포트']);
  const reportLink = nav.getByRole('link', { name: '역량 리포트' });
  await reportLink.click();
  await expect(page).toHaveURL('/reports');
  await expect(page.getByRole('heading', { level: 1, name: '역량 리포트' })).toBeVisible();
  expect((await page.reload())?.status()).toBe(200);
  await expect(reportLink).toHaveAttribute('aria-current', 'page');
  const footer = page.getByRole('contentinfo');
  await expect(footer.getByRole('button', { name: '이용약관' })).toBeVisible();
  await expect(footer.getByRole('button', { name: '개인정보처리방침' })).toBeVisible();
  const list = page.getByRole('list', { name: '공고별 역량 리포트' });
  await expect(
    list.getByRole('button', { name: '위버 Platform Engineer 리포트 확인하기' }),
  ).toBeVisible();
  await footer.getByRole('button', { name: '고객지원' }).click();
  await expect(page).toHaveURL('/support');
});

test('비로그인 사용자가 역량 리포트 주소를 열면 로그인으로 이동한다', async ({ page }) => {
  const requests = await mockReportApis(page);
  await page.goto('/reports');
  await expect(page).toHaveURL('/login');
  expect(requests).toEqual([]);
});

test('회원 세션 복구에 실패하면 공고와 회차를 조회하지 않고 로그인으로 이동한다', async ({
  page,
}) => {
  await mockMember(page);
  const requests = await mockReportApis(page);
  await page.route('**/api/auth/reissue', (route) => route.fulfill({ status: 401 }));
  await page.goto('/reports');
  await expect(page).toHaveURL('/login');
  expect(requests).toEqual([]);
});

test('리포트 헤더에 포인트가 표시되는 너비에서만 잔액을 조회한다', async ({ page }) => {
  await mockMember(page);
  await mockReportApis(page);
  let reads = 0;
  await page.route('**/api/home/points', (route) => {
    reads++;
    return route.fulfill({ json: { data: { balance: 300 } } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/reports');
  await expect(
    page.getByRole('button', { name: '위버 Platform Engineer 리포트 확인하기' }),
  ).toBeVisible();
  expect(reads).toBe(0);
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.getByLabel('보유 포인트 300P')).toBeVisible();
  expect(reads).toBe(1);
});

test('공고별 면접 횟수를 표시하고 회사·포지션 검색과 선택에 추가 요청이 없다', async ({ page }) => {
  await mockMember(page);
  const requests = await mockReportApis(page);
  await page.goto('/reports');
  const list = page.getByRole('list', { name: '공고별 역량 리포트' });
  const cards = list.getByRole('listitem');
  await expect(cards).toHaveCount(3);
  await expect(list.getByRole('heading', { level: 2 })).toHaveText([
    'UI 개발자',
    'Platform Engineer',
    'UI 개발자',
  ]);
  await expect(cards.nth(0)).toContainText('2회 진행');
  await expect(cards.nth(1)).toContainText('1회 진행');
  await expect(cards.nth(2)).toContainText('1회 진행');
  await expect(page.getByText('공개채용')).toHaveCount(0);
  await expect(page.getByText(/예시 공고/)).toHaveCount(0);

  const search = page.getByRole('searchbox');
  await search.fill('  bIt La  ');
  await expect(cards).toHaveCount(2);
  await expect(list.getByText('Orbit Labs', { exact: true })).toHaveCount(2);
  await search.fill('  FoRm enG  ');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('위버');
  await search.fill('일치하지 않는 검색어');
  await expect(cards).toHaveCount(0);
  await expect(page.getByRole('status').filter({ hasText: '검색 결과가 없어요.' })).toBeVisible();
  await search.clear();
  await expect(cards).toHaveCount(3);
  await list.getByRole('button', { name: '위버 Platform Engineer 리포트 확인하기' }).click();
  await expect(page.getByText('상세 리포트는 준비 중이에요.', { exact: true })).toBeVisible();
  await expect(page.getByText(/예시 공고/)).toHaveCount(0);
  expect([...requests].sort()).toEqual(
    [
      '/api/job-postings',
      ...reportPostings.map(
        ({ postingPublicId }) => `/api/job-postings/${postingPublicId}/interviews`,
      ),
    ].sort(),
  );
});

test('리포트 카드는 1440px에서 3열, 390px에서 1열이며 키보드로 접근할 수 있다', async ({
  page,
}) => {
  await mockMember(page);
  await mockReportApis(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/reports');
  const list = page.getByRole('list', { name: '공고별 역량 리포트' });
  const cards = list.getByRole('listitem');
  await expect(cards).toHaveCount(3);
  const cardGrid = () =>
    cards.evaluateAll((items) => {
      const bounds = items.map((item) => item.getBoundingClientRect());
      return {
        columns: new Set(bounds.map(({ left }) => left)).size,
        rows: new Set(bounds.map(({ top }) => top)).size,
      };
    });
  await expect.poll(cardGrid).toEqual({ columns: 3, rows: 1 });
  await page.getByRole('searchbox').focus();
  for (const [index, name] of [
    'Orbit Labs UI 개발자 리포트 확인하기',
    '위버 Platform Engineer 리포트 확인하기',
    'Orbit Labs UI 개발자 리포트 확인하기',
  ].entries()) {
    await page.keyboard.press('Tab');
    await expect(cards.nth(index).getByRole('button', { name, exact: true })).toBeFocused();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(cardGrid).toEqual({ columns: 1, rows: 3 });
});

test('모든 공고의 면접 횟수가 0이면 빈 리포트를 표시한다', async ({ page }) => {
  await mockMember(page);
  const zeroSessionPosting = reportPostings[2];
  const requests = await mockReportApis(page, [zeroSessionPosting]);
  await page.goto('/reports');
  await expect(page.getByText('아직 확인할 역량 리포트가 없어요.')).toBeVisible();
  await expect(page.getByRole('list', { name: '공고별 역량 리포트' })).toHaveCount(0);
  expect(requests).toEqual([
    '/api/job-postings',
    `/api/job-postings/${zeroSessionPosting.postingPublicId}/interviews`,
  ]);
});

test('공고 목록과 마지막 회차 응답을 기다리는 동안 검색을 비활성화하고 일부 결과를 표시하지 않는다', async ({
  page,
}) => {
  await mockMember(page);
  const requests = await mockReportApis(page);
  const pendingPath = `/api/job-postings/${reportPostings[0].postingPublicId}/interviews`;
  const listResponse = Promise.withResolvers<void>();
  const sessionResponse = Promise.withResolvers<void>();
  await page.route('**/api/job-postings', async (route) => {
    await listResponse.promise;
    await route.fallback();
  });
  await page.route(`**${pendingPath}`, async (route) => {
    await sessionResponse.promise;
    await route.fallback();
  });
  const loading = page.getByRole('status').filter({ hasText: '역량 리포트를 불러오고 있어요.' });
  try {
    await page.goto('/reports');
    await expect.poll(() => requests).toEqual(['/api/job-postings']);
    await expect(loading).toBeVisible();
    await expect(page.getByRole('searchbox')).toBeDisabled();
    listResponse.resolve();
    await expect
      .poll(() => requests.filter((path) => path.endsWith('/interviews')).length)
      .toBe(reportPostings.length);
    await expect(loading).toBeVisible();
    await expect(page.getByRole('searchbox')).toBeDisabled();
    await expect(page.getByRole('list', { name: '공고별 역량 리포트' })).toHaveCount(0);
  } finally {
    listResponse.resolve();
    sessionResponse.resolve();
  }
  await expect(
    page.getByRole('button', { name: '위버 Platform Engineer 리포트 확인하기' }),
  ).toBeVisible();
  await expect(page.getByRole('searchbox')).toBeEnabled();
});

for (const failedRequest of ['공고 목록', '개별 회차']) {
  test(`${failedRequest} 조회 실패 후 재시도하면 공고부터 다시 읽어 면접 횟수를 복구한다`, async ({
    page,
  }) => {
    await mockMember(page);
    const requests = await mockReportApis(page);
    const failedPath =
      failedRequest === '공고 목록'
        ? '/api/job-postings'
        : `/api/job-postings/${reportPostings[0].postingPublicId}/interviews`;
    await page.route(
      `**${failedPath}`,
      (route) => route.fulfill({ status: 500, json: { message: '조회 실패' } }),
      { times: 1 },
    );
    await page.goto('/reports');
    const alert = page.getByRole('alert').filter({ hasText: '역량 리포트를 불러오지 못했어요.' });
    await expect(alert).toBeVisible();
    await expect(page.getByRole('list', { name: '공고별 역량 리포트' })).toHaveCount(0);
    await expect(page.getByText('아직 확인할 역량 리포트가 없어요.')).toHaveCount(0);
    const retry = alert.getByRole('button', { name: '다시 시도' });
    await expect(retry).toBeEnabled();
    await retry.click();
    const cards = page.getByRole('list', { name: '공고별 역량 리포트' }).getByRole('listitem');
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText('2회 진행');
    await expect(alert).toHaveCount(0);
    expect(requests.filter((path) => path === '/api/job-postings')).toHaveLength(2);
    expect(requests.filter((path) => path === failedPath)).toHaveLength(2);
  });
}

test('홈에서 지원서류와 면접 횟수를 확인하고 선택한 공고의 준비 상세로 이동한다', async ({
  page,
}) => {
  await mockMember(page);
  await page.route('**/api/home/postings', (route) =>
    route.fulfill({
      json: {
        data: {
          total: 2,
          postings: [
            {
              ...posting,
              documents: [
                { kind: 'resume', status: 'complete', required: true },
                { kind: 'coverLetter', status: 'inProgress', required: true },
                { kind: 'portfolio', status: 'complete', required: true },
              ],
              interviewCount: 2,
            },
            {
              id: 'posting-2',
              companyName: '다른 기업',
              positionName: '기획자',
              documents: [],
              interviewCount: 0,
            },
          ],
        },
      },
    }),
  );
  await page.goto('/home');
  const cards = page.getByRole('list', { name: '준비 중인 공고 목록' }).getByRole('listitem');
  await expect(cards.first()).toContainText('2/3 준비 완료');
  await expect(cards.first()).toContainText('2회 진행');
  await expect(cards.last()).toContainText('등록된 서류 없음');
  await expect(cards.last()).toContainText('0회 진행');
  await expect(
    cards.last().getByRole('button', { name: '다른 기업 기획자 이어서 준비하기' }),
  ).toBeEnabled();
  await cards
    .first()
    .getByRole('button', { name: '위버 프론트엔드 개발자 이어서 준비하기' })
    .click();
  await expect(page).toHaveURL('/preparation/posting-1');
  const detail = page.getByRole('main');
  await expect(detail.getByText(posting.companyName, { exact: true })).toBeVisible();
  await expect(detail.getByRole('heading', { name: posting.positionName, level: 1 })).toBeVisible();
});

async function seedIndependentDocuments(page: Page) {
  await page.goto('/preparation');
  await page.evaluate(
    ({ master, posting }) => {
      const data = JSON.parse(sessionStorage.getItem('weiver.preparation.drafts')!);
      data.state.postings.push({ ...posting, id: 'posting-2', companyName: '다른 기업' });
      data.state.resumes = {
        'posting-1': { ...master, education: [{ ...master.education[0], school: '공고 A 학교' }] },
        'posting-2': { ...master, education: [{ ...master.education[0], school: '공고 B 학교' }] },
      };
      data.state.coverLetters = {
        'posting-1': {
          questions: [{ id: 'question-a', question: '공고 A 지원동기', answer: 'A의 답변' }],
        },
        'posting-2': {
          questions: [{ id: 'question-b', question: '공고 B 지원동기', answer: 'B의 답변' }],
        },
      };
      sessionStorage.setItem('weiver.preparation.drafts', JSON.stringify(data));
    },
    { master: masterResume, posting },
  );
}

test('공고 저장본을 우선 표시하고 마스터본 덮어쓰기는 확인·저장 후에만 반영한다', async ({
  page,
}) => {
  await mockMember(page, true);
  await seedIndependentDocuments(page);
  await page.goto('/preparation/posting-1/resume');
  await expect(page.getByRole('heading', { name: /공고 A 학교/ })).toBeVisible();
  await page
    .getByRole('button', { name: '대학교 (4년제) · 공고 A 학교 · 컴퓨터공학 수정' })
    .click();
  await page.getByRole('textbox', { name: '학교명', exact: true }).fill('저장 전 A 편집');
  const load = page.getByRole('button', { name: '마스터본 불러오기', exact: true });
  await load.click();
  await page.getByRole('alertdialog').getByRole('button', { name: '취소', exact: true }).click();
  await expect(page.getByRole('textbox', { name: '학교명', exact: true })).toHaveValue(
    '저장 전 A 편집',
  );
  await expect(load).toBeFocused();
  await load.click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '불러오기', exact: true })
    .click();
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: /공고 A 학교/ })).toBeVisible();
  await load.click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '불러오기', exact: true })
    .click();
  await page.getByRole('button', { name: '임시 저장', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toBeVisible();
  await page.goto('/preparation/posting-2/resume');
  await expect(page.getByRole('heading', { name: /공고 B 학교/ })).toBeVisible();
});

test('마스터본이 없어져도 독립 저장한 공고 이력서는 계속 편집할 수 있다', async ({ page }) => {
  await mockMember(page);
  await seedIndependentDocuments(page);
  await page.goto('/preparation/posting-1/resume');
  await expect(page).toHaveURL('/preparation/posting-1/resume');
  await expect(page.getByRole('heading', { name: /공고 A 학교/ })).toBeVisible();
  await expect(page.getByRole('button', { name: '마스터본 불러오기', exact: true })).toBeDisabled();
});

test('자기소개서와 포트폴리오도 공고별로 편집·저장하며 서류 이동에서 공고 ID를 유지한다', async ({
  page,
}) => {
  await mockMember(page, true);
  await seedIndependentDocuments(page);
  await page.goto('/preparation/posting-1/cover-letter');
  await expect(page.getByRole('heading', { name: '공고 A 지원동기', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '공고 A 지원동기 수정', exact: true }).click();
  await page
    .getByRole('textbox', { name: '자기소개서 본문 내용 *', exact: true })
    .fill('A의 수정 답변');
  await page.getByRole('button', { name: '임시 저장', exact: true }).click();
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /포트폴리오/ })
    .click();
  await expect(page).toHaveURL('/preparation/posting-1/portfolio');
  await page.getByLabel('포트폴리오 PDF 파일').setInputFiles({
    name: '공고-A.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4 mock'),
  });
  await page
    .getByRole('form', { name: '포트폴리오 등록', exact: true })
    .getByRole('button', { name: '저장', exact: true })
    .click();
  await page.getByRole('button', { name: '임시 저장', exact: true }).click();
  await page.getByRole('button', { name: /공고 상세/ }).click();
  await page
    .getByRole('navigation', { name: '지원 공고 빠르게 보기' })
    .getByRole('button', { name: /다른 기업/ })
    .click();
  await page.getByRole('button', { name: '자기소개서 수정하기' }).click();
  await expect(page).toHaveURL('/preparation/posting-2/cover-letter');
  await expect(page.getByText('B의 답변', { exact: true })).toBeVisible();
  await expect(page.getByText('A의 수정 답변', { exact: true })).toHaveCount(0);
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /포트폴리오/ })
    .click();
  await expect(page).toHaveURL('/preparation/posting-2/portfolio');
  await expect(page.getByRole('heading', { name: '공고-A.pdf', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: /공고 상세/ }).click();
  await page
    .getByRole('navigation', { name: '지원 공고 빠르게 보기' })
    .getByRole('button', { name: /위버/ })
    .click();
  await page.getByRole('button', { name: '포트폴리오 수정하기' }).click();
  await expect(page.getByRole('heading', { name: '공고-A.pdf', exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /자기소개서/ })
    .click();
  await expect(page.getByText('A의 수정 답변', { exact: true })).toBeVisible();
});

test('홈 → 지원 준비 → 공고 등록 → 마스터본 선행 작성 분기와 복귀 경로를 유지한다', async ({
  page,
}) => {
  await mockMember(page, false, false);
  await page.goto('/home');
  const navigation = page.getByRole('navigation', { name: '주 메뉴' });
  await navigation.getByRole('link', { name: '지원준비' }).click();
  await expect(page).toHaveURL('/preparation');
  await expect(navigation.getByRole('link', { name: '지원준비' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(navigation.getByRole('link', { name: '홈' })).not.toHaveAttribute('aria-current');
  await page.getByRole('button', { name: '공고 등록', exact: true }).click();
  const path = await registerPosting(page);
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  const id = path.split('/').pop()!;
  await expect(page).toHaveURL(`/resume/master?postingId=${id}`);
  await expect(page.getByRole('heading', { name: '이력서 마스터본 작성' })).toBeVisible();
  const documents = page.getByRole('navigation', { name: '작성 필요 서류' });
  await expect(documents).not.toContainText('자기소개서');
  await expect(documents).not.toContainText('포트폴리오');
  await page.getByRole('button', { name: '저장하고 공고 이력서 작성' }).click();
  await expect(page.getByRole('alert')).toContainText('학력을 1개 이상');
  await page.getByRole('button', { name: '임시 저장', exact: true }).click();
  await page.goBack();
  await expect(page).toHaveURL(path);
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL(`/resume/master?postingId=${id}`);
  await page.reload();
  await expect(page.getByRole('heading', { name: '이력서 마스터본 작성' })).toBeVisible();
  await page.getByRole('button', { name: '학력 추가', exact: true }).click();
  const form = page.getByRole('form', { name: '학력 정보 입력' });
  await form.getByRole('combobox', { name: '학력구분' }).click();
  await page.getByRole('option', { name: '대학교 (4년제)', exact: true }).click();
  await form.getByRole('textbox', { name: '학교명', exact: true }).fill(education.school);
  await form.getByRole('textbox', { name: '전공', exact: true }).fill(education.major);
  await form.getByRole('textbox', { name: '학점', exact: true }).fill(education.grade);
  await form.getByRole('combobox', { name: '만점', exact: true }).click();
  await page.getByRole('option', { name: '4.5', exact: true }).click();
  for (const [name, year, month] of [
    ['입학년월', '2020년', '2020년 3월'],
    ['졸업년월', '2024년', '2024년 2월'],
  ]) {
    await form.getByRole('combobox', { name }).click();
    const calendar = page.getByRole('dialog', { name: `${name} 달력` });
    await calendar.getByRole('combobox', { name: '연도 선택' }).click();
    await page.getByRole('option', { name: year, exact: true }).click();
    await calendar.getByRole('button', { name: month, exact: true }).click();
  }
  await form.getByRole('combobox', { name: '졸업상태' }).click();
  await page.getByRole('option', { name: '졸업', exact: true }).click();
  await form.getByRole('button', { name: '저장', exact: true }).click();
  await page.getByRole('button', { name: '저장하고 공고 이력서 작성' }).click();
  await expect(page).toHaveURL(`${path}/resume`);
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toHaveCount(0);
  await page.getByRole('button', { name: '마스터본 불러오기', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: '대학교 (4년제) · 위버대학교 · 컴퓨터공학', exact: true }),
  ).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(path);
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL(`${path}/resume`);
});

test('마스터본이 있으면 바로 진입하고 공고별 변경은 마스터본과 다른 공고에 영향을 주지 않는다', async ({
  page,
}) => {
  await mockMember(page, true);
  await page.goto('/preparation/posting-1/resume');
  await expect(page).toHaveURL('/preparation/posting-1/resume');
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toHaveCount(0);
  await page.getByRole('button', { name: '마스터본 불러오기', exact: true }).click();
  await page
    .getByRole('button', { name: '대학교 (4년제) · 위버대학교 · 컴퓨터공학 수정', exact: true })
    .click();
  await page.getByRole('textbox', { name: '학교명', exact: true }).fill('공고별 학교');
  await page.getByRole('button', { name: '임시 저장', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('heading', { name: /공고별 학교/ })).toBeVisible();
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /자기소개서/ })
    .click();
  await expect(page).toHaveURL('/preparation/posting-1/cover-letter');
  await page.reload();
  await expect(page.getByRole('heading', { name: '자기소개서', exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /포트폴리오/ })
    .click();
  await expect(page).toHaveURL('/preparation/posting-1/portfolio');
  await page.reload();
  await expect(page.getByRole('heading', { name: '포트폴리오', exact: true })).toBeVisible();
  await page.goto('/preparation/new');
  const nextPath = await registerPosting(page, '다른 공고');
  await page.getByRole('button', { name: '이력서 작성하기' }).click();
  await expect(page).toHaveURL(`${nextPath}/resume`);
  await page.getByRole('button', { name: '마스터본 불러오기', exact: true }).click();
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /공고별 학교/ })).toHaveCount(0);
  await page.goto('/resume/master');
  await expect(page.getByRole('heading', { name: /위버대학교/ })).toBeVisible();
});

test('서류 사이드바의 이력서 이동도 마스터본 선행 조건을 적용한다', async ({ page }) => {
  await mockMember(page);
  await page.goto('/preparation/posting-1/cover-letter');
  await page
    .getByRole('navigation', { name: '작성 필요 서류' })
    .getByRole('button', { name: /이력서/ })
    .click();
  await expect(page).toHaveURL('/resume/master?postingId=posting-1');
  await expect(page.getByRole('button', { name: /공고 상세/ })).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL('/preparation/posting-1/cover-letter');
});

test('없는 공고는 편집기나 마스터본으로 진입하지 않는다', async ({ page }) => {
  await mockMember(page);
  for (const path of [
    '/preparation/missing/resume',
    '/preparation/missing/edit',
    '/resume/master?postingId=missing',
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.getByRole('heading', { name: '공고를 찾을 수 없어요.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '이력서 마스터본 작성' })).toHaveCount(0);
  }
});

test('공고 수정·삭제 후 뒤로가기로 삭제한 공고 이력서를 열 수 없다', async ({ page }) => {
  await mockMember(page, true);
  await page.goto('/preparation/posting-1/edit');
  await page.getByLabel('회사명 *', { exact: true }).fill('수정한 위버');
  await page.getByRole('button', { name: '변경사항 저장' }).click();
  await expect(page).toHaveURL('/preparation/posting-1');
  await expect(page.getByText('수정한 위버', { exact: true }).last()).toBeVisible();
  await page.getByRole('button', { name: '삭제', exact: true }).click();
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: '공고 삭제', exact: true })
    .click();
  await expect(page).toHaveURL('/preparation');
  await page.goBack();
  await expect(page.getByRole('heading', { name: '공고를 찾을 수 없어요.' })).toBeVisible();
  await page.goto('/preparation/posting-1/resume');
  await expect(page.getByRole('heading', { name: '공고를 찾을 수 없어요.' })).toBeVisible();
});

test('비로그인 사용자는 지원 준비 및 마스터본 직접 접근 시 로그인으로 이동한다', async ({
  page,
}) => {
  for (const path of [
    '/preparation',
    '/preparation/new',
    '/preparation/posting-1/resume',
    '/resume/master?postingId=posting-1',
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page).toHaveURL('/login');
  }
});

test('등록한 동적 경로만 앱을 제공하고 알 수 없는 하위 경로는 404를 반환한다', async ({
  request,
}) => {
  for (const path of [
    '/preparation',
    '/preparation/new',
    '/preparation/id',
    '/preparation/id/edit',
    '/preparation/id/resume',
    '/preparation/id/cover-letter',
    '/preparation/id/portfolio',
    '/preparation/id/interview/prepare',
    '/resume/master',
  ]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  expect((await request.get('/preparation/id/unknown')).status()).toBe(404);
});

test('홈에서 마스터본을 직접 편집하고 저장 후 홈으로 돌아온다', async ({ page }, testInfo) => {
  await mockMember(page, true);
  await page.goto('/home');
  await page.getByRole('button', { name: '이력서 수정하기', exact: true }).click();
  await expect(page).toHaveURL('/resume/master');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: '이력서 마스터본 작성', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: /공고 상세/ })).toHaveCount(0);
  await expect(page.getByText(/서버에는 저장되지|현재 탭에 임시/)).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('master-resume-home.png') });
  await page.getByRole('button', { name: '저장하고 홈으로', exact: true }).click();
  await expect(page).toHaveURL('/home');
});

test('지원준비에서 리포트를 열 때 서버 세션이 만료되면 로그인으로 이동한다', async ({ page }) => {
  await mockMember(page);
  await mockReportApis(page);
  await page.goto('/preparation');
  await expect(page.getByRole('button', { name: '김위버 프로필' })).toBeVisible();
  await page.route('**/api/home/points', (route) => route.fulfill({ status: 401 }));
  await page.route('**/api/auth/reissue', (route) => route.fulfill({ status: 401 }));

  await page.getByRole('link', { name: '역량 리포트' }).click();

  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('heading', { name: '역량 리포트' })).toHaveCount(0);
});

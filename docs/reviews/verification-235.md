# #235 분석 탭 통합 검증

#233 공고 목록과 #234 상세 셸이 포함된 `c226a48`을 `feat/#235`에 병합했다. 두 패널은 `ReportAnalysisBody`가 전달한 같은 회차 ID와 `report`를 읽는다. 요약과 스킬핏은 같은 역량 행 판독 함수를, 컬처핏과 공통 패널은 같은 유형 판정 함수를 사용한다. [탭 연결](../../src/pages/reports/detail/analysis-body.tsx) · [공통 평가 기준](../../src/lib/report-analysis.ts)

## 브라우저에서 확인한 흐름

개발 MSW에서 바다데이터 데이터 엔지니어 공고를 선택했다. 2회차 요약 → 스킬핏 → 성장가능성 답변 근거 → 컬처핏으로 이동하는 동안 세션 상세 GET은 총 1회였다. 기술 정확성은 Lv.5였고, 컬처핏은 안정·질서 0%와 자율·혁신 미제공을 구분했다.

1회차를 선택하자 상세 GET이 1회 추가됐다. 컬처핏 본문과 공통 패널에 ‘공격적 혁신가’가 표시됐고 상위 축은 자율·혁신 84%, 성과·영향 76%였다. 근거 ID가 다른 성장가능성 인용 두 건은 문장이 같아도 각각 표시됐다. 360px에서 문서 너비는 360px였고 대화상자 안에서 두 인용이 줄바꿈됐다. 열린 상태에서 브라우저 뒤로 가기를 누르자 2회차로 복귀하고 대화상자가 사라졌다. 별도 Playwright 테스트에서는 2회차 응답을 보류하고 로딩 안내가 보이는 동안 이미 이전 인용과 대화상자가 모두 DOM에서 제거됐음을 확인했다.

[스킬핏 데스크톱](../screenshots/235-analysis-skill-desktop.png) · [컬처핏 모바일](../screenshots/235-analysis-culture-mobile.png) · [근거 대화상자 모바일](../screenshots/235-analysis-evidence-mobile.png)

## 테스트 결과

| 검증              | 결과                                                                                                                                                                           |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ATDD              | 독립 Storybook 인수 4건은 패널 구현 전 실패했다. 통합 인수도 상세 셸 연결 전에 실패했고, #234 셸만 있는 상태에서는 기술 정확성 근거 버튼을 찾지 못했다. 연결 후 모두 통과했다. |
| 단위·RTL·MSW      | `pnpm test:coverage --run --maxWorkers=3`에서 53개 파일 526건 통과. 커버리지 임계값 판정은 아래 표에 기록했다.                                                                 |
| 프로덕션 미리보기 | `CI=true E2E_PORT=3135 pnpm test:e2e --workers=3` 전체 Chromium 72건 통과                                                                                                      |
| 개발 MSW          | `MOCK_E2E_PORT=3235 pnpm test:e2e:mock --workers=1` 2건 통과. 여러 검증을 동시에 실행했을 때 기존 홈 시나리오의 5초 대기가 만료돼 두 시나리오를 단독으로 다시 실행했다.        |
| Storybook         | `pnpm test:storybook --run --maxWorkers=3` 310건 통과. `pnpm exec playwright test --config=playwright.storybook.config.ts` 독립 인수 4건 통과                                  |
| 정적 검사         | `pnpm lint:check`, `pnpm typecheck`, `pnpm build`, `pnpm build-storybook` 통과. Vite의 500 kB 초과 청크 안내가 출력됐다.                                                       |
| 독립 Codex 리뷰   | 단독 패널과 통합 각각 수정 후 PASS. [패널 재검토](./code-%23235-round2.md) · [통합 지적](./code-%23235-round3.md) · [통합 재검토](./code-%23235-round4.md)                     |

### 단위 커버리지

| 범위                                                |   구문 |   분기 |   함수 |     줄 |
| --------------------------------------------------- | -----: | -----: | -----: | -----: |
| #235 패널·연결·공유 판정 및 요약 컴포넌트 10개 파일 |   100% | 98.47% |   100% |   100% |
| 통합 브랜치 전체                                    | 65.71% | 56.52% | 54.69% | 67.16% |
| 개발 전 `dee9f20` 전체                              | 61.02% | 49.58% | 47.31% | 62.61% |

전체 커버리지 명령은 저장소의 전역 70% 기준 미달로 종료 코드 1을 반환했다. 비교 기준 커밋도 같은 설정과 의존성으로 측정했다. 해당 기능 범위는 아래 명령으로 재현할 수 있다.

```sh
pnpm exec vitest run --project unit src/pages/reports/detail \
  --coverage.enabled \
  --coverage.include='src/pages/reports/detail/{summary,analysis-body,analysis-shared,culture-fit-panel,skill-analysis,skill-fit-panel,skill-radar}.{ts,tsx}' \
  --coverage.include='src/lib/{report-analysis,report-culture-style,is-record}.ts' \
  --coverage.reporter=text
```

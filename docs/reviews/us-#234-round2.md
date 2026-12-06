# #234 회차 상세·요약 기획 리뷰 R2

**PASS · Critical 0 · Major 0 · Minor 1** (2026-12-06)

사용자의 Codex 전용 지시에 따라 기획 작성에 참여하지 않은 새 Codex 세션이 수정본 전체를 검토했다. 리뷰어에게는 R1 판정이 전달되지 않았다. 검토본 SHA-256은 `8a73ace253cbc063c090452e5cd03c56b5e4b50902316ec1d5183d1c295d4e2f`다. 작업 폴더의 `.cmux/debates/234-session-summary-plan/`에 `plan-r2.md`, `codex-prompt-r2.txt`, `codex-r2.md`와 칠판 기록을 보관한다.

## 검토 근거

- 서버의 최신순 정렬, 본인 소유권 검사, 공고 ID 및 리포트가 각각 null인 레거시 응답을 AC1–4·7–9와 대조했다. [서버 PR #240](https://github.com/TEAM-WEIVER/WEIVER-SERVER/pull/240)
- 운영 OpenAPI 사본에서 공고별 이력서 유형·공고 ID·경력의 정렬과 필드를 확인했다. 일곱 평가 항목은 생산자 원문, 컬처핏 좌표의 0 경계는 서버 분류 코드와 대조했다. [운영 OpenAPI](https://api.weiverai.com/v3/api-docs) · [서버 분류 코드](https://github.com/TEAM-WEIVER/WEIVER-SERVER/blob/26696dfd85ff54de15920042b5981a77451ca4ad/src/main/java/com/weiver/analysis/service/CulturefitAxisService.java)
- 회원 가드와 공통 헤더, Vite 및 Vercel 진입 경로, 현재 목록 E2E와 제공된 Figma 캡처를 확인했다. #233의 공고·회차 목록과 #235의 본문 사이에서 #234가 URL의 세션 상세 한 건을 소유하도록 기획했다.

## 사람 검증에 넘긴 Minor

프로필 조회가 HTTP 200이어도 `ApplicantDTO` 전체가 null일 수 있다(`src/lib/onboarding-api.ts`의 `ApplicantsAllData`). 제안은 프로필 영역에 ‘프로필 정보 미제공’을 표시하면서 해당 회차의 요약과 패널을 계속 보여주는 것이다. 사용자가 Figma와 기획서 기준으로 구현을 승인했다. 이 제안은 제품의 프로필 빈 상태에 반영하고 RTL로 확인한다.

이번 PASS의 범위는 기획이다. 인증된 운영 데이터, API 호출 횟수 및 구현 화면은 이후 개발 검증 대상이다.

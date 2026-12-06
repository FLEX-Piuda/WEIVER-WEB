# #233 코드 검토 · 1차

**판정 PASS** · Critical 0, Major 0, Minor 0. 구현에 참여하지 않은 Codex 세션 `code_review_r1`이 이슈와 서버 PR, 변경 코드 및 테스트를 대조했다.

- 공고 공개 ID로 조회한 응답을 원래 공고 순서에 연결하며 세션의 순서·시각 원문·상태를 보존한다. 일부 응답 실패는 오류로 전달되고 화면을 떠나거나 재시도하면 요청 신호가 취소된다.
- 공용 카드가 제목 수준, 버튼 이름, 클릭 콜백과 홈의 비활성 상태를 보존한다. 회원 가드 안에서 목록이 로드되고 MSW 핸들러는 개발 모드에서 501 기본 핸들러보다 먼저 등록된다.
- 검토자가 어댑터, MSW, 홈 카드, 리포트 페이지의 단위 테스트 9개를 독립 실행해 모두 통과했다.

[회차 계약](https://github.com/TEAM-WEIVER/WEIVER-SERVER/pull/240) · [조회 어댑터](../../src/lib/reports-api.ts) · [공용 카드](../../src/components/common/job-posting-card.tsx) · [목록 라우트](../../src/pages/reports/route.tsx)

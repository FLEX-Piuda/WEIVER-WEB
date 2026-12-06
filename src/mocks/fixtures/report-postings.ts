export const dataEngineerSessionIds = {
  latest: '3331f43e-7167-4ca3-b3a5-47904d65dc27',
  previous: '66d43d4b-b8da-44d1-a8cc-4d9679594a49',
};

/** 개발용 공고·면접 API 응답. 회차 순서는 서버와 같은 시작 시각 내림차순이다. */
export const reportPostingFixtures = [
  {
    posting: {
      postingPublicId: '7cbe2b13-f522-4fcb-b346-33971a84d1f0',
      companyName: '모래소프트',
      positionName: '프론트엔드 개발자',
      description: '채용 서비스의 웹 화면을 개발합니다.',
      url: 'https://jobs.example.test/openings/frontend',
    },
    sessions: [
      {
        interview_session_id: '2eacd6ec-33da-4fa0-a7b2-e02233fd35b6',
        started_at: '2026-12-06T10:30:00',
        status: 'FINISHED',
      },
      {
        interview_session_id: '27b5a50e-b257-4936-8e61-15726d998eaa',
        started_at: '2026-12-02T14:15:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
  {
    posting: {
      postingPublicId: '3671c64f-c9ca-471b-bb01-e12092388441',
      companyName: '바다데이터',
      positionName: '데이터 엔지니어',
      description: '데이터 수집 및 분석 환경을 구축합니다.',
      url: 'https://jobs.example.test/openings/data',
    },
    sessions: [
      {
        interview_session_id: dataEngineerSessionIds.latest,
        started_at: '2026-12-05T11:00:00',
        status: 'REPORT_COMPLETED',
      },
      {
        interview_session_id: dataEngineerSessionIds.previous,
        started_at: '2026-11-27T09:00:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
  {
    posting: {
      postingPublicId: '042d01e2-f87e-40fb-8408-01eca0542324',
      companyName: '나무랩',
      positionName: '프로덕트 디자이너',
      description: '모바일 제품의 사용자 경험을 설계합니다.',
      url: 'https://jobs.example.test/openings/design',
    },
    sessions: [
      {
        interview_session_id: '808944ff-c51b-4380-af34-d2e3ad435365',
        started_at: '2026-12-04T09:20:00',
        status: 'REPORT_COMPLETED',
      },
    ],
  },
  {
    posting: {
      postingPublicId: 'feb2b587-3a3d-4025-a8bd-1d5e15495a28',
      companyName: '모래소프트',
      positionName: '백엔드 개발자',
      description: '채용 서비스의 서버를 개발합니다.',
      url: 'https://jobs.example.test/openings/backend',
    },
    sessions: [],
  },
];

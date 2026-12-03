import type { Page, WebSocketRoute } from '@playwright/test';

/** 운영 서버로 연결하지 않고 실제 STOMP 클라이언트의 구독·시작·질문 흐름을 검증한다. */
export async function mockInterviewSocket(page: Page) {
  let route: WebSocketRoute | undefined;
  let subscription = '';
  let messageId = 0;
  const state = { starts: 0 };
  const send = (payload: Record<string, unknown>) => {
    const body = JSON.stringify(payload);
    route?.send(
      `MESSAGE\nsubscription:${subscription}\nmessage-id:${++messageId}\ndestination:/user/queue/interviews\ncontent-type:application/json\ncontent-length:${Buffer.byteLength(body)}\n\n${body}\0`,
    );
  };
  const question = (sequence: number) =>
    send({
      type: 'QUESTION_READY',
      interview_session_id: 'session-e2e',
      status: 'QUESTION_READY',
      question_code: sequence === 1 ? 'S_001' : 'C_001',
      sequence,
      question:
        sequence === 1
          ? '문제를 해결했던 기술 경험을 설명해 주세요.'
          : '팀원과 의견이 달랐을 때 어떻게 합의했나요?',
      message: null,
      audio_url: null,
      audio_status: 'UNAVAILABLE',
    });
  await page.routeWebSocket('**/ws', (socket) => {
    route = socket;
    socket.onMessage((message) => {
      const frame = message.toString();
      if (frame.startsWith('CONNECT\n') || frame.startsWith('STOMP\n'))
        socket.send('CONNECTED\nversion:1.2\nheart-beat:0,0\n\n\0');
      if (frame.startsWith('SUBSCRIBE\n')) {
        subscription = /^id:(.+)$/m.exec(frame)?.[1] ?? '';
        const receipt = /^receipt:(.+)$/m.exec(frame)?.[1];
        if (receipt) socket.send(`RECEIPT\nreceipt-id:${receipt}\n\n\0`);
      }
      if (frame.startsWith('SEND\n') && frame.includes('destination:/app/interviews/start')) {
        state.starts += 1;
        send({ type: 'SESSION_STARTED', interview_session_id: 'session-e2e' });
        question(1);
      }
    });
  });
  return { state, send, question };
}

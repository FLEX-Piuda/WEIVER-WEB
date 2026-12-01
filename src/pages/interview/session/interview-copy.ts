export type InterviewRound = 'technical' | 'personality';

export function interviewRound(questionCode: string | null): InterviewRound {
  return questionCode?.startsWith('C_') ? 'personality' : 'technical';
}

export function interviewCopy(round: InterviewRound, started: boolean, finished: boolean) {
  const type = round === 'technical' ? '기술 면접' : '인적성 면접';
  const number = round === 'technical' ? '1차' : '2차';
  return {
    type,
    title: finished
      ? '면접이 완료되었어요.'
      : started
        ? `${number} 면접 - ${type}을 진행하고 있어요.`
        : `곧, ${number} 면접이 시작됩니다.`,
    description: finished
      ? '오른쪽 버튼을 클릭해 면접을 완료하세요.'
      : '면접 중에 문제가 생기면 오른쪽 오류 버튼을 클릭해 주세요.',
  };
}

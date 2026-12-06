import { useNavigate } from 'react-router';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { reportDetailPath } from '@/lib/report-paths';
import type { ReportSessionSummary } from '@/lib/reports-api';

export function sessionDate(value: string) {
  return value.slice(0, 16).replace('T', ' ');
}

export function SessionSelector({
  sessions,
  selectedId,
}: {
  sessions: ReportSessionSummary[];
  selectedId: string;
}) {
  const navigate = useNavigate();
  const selected = sessions.find(
    (session) => session.interviewSessionId.toLowerCase() === selectedId.toLowerCase(),
  );
  if (!selected) {
    return <p className="text-body3 text-text-secondary">회차 정보를 확인할 수 없어요.</p>;
  }
  if (sessions.length === 1) {
    return (
      <p className="text-body3 text-text-secondary">{sessionDate(sessions[0].startedAt)} · 1회차</p>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="report-session" className="text-body3 text-text-secondary">
        면접 회차
      </label>
      <Select
        value={selected.interviewSessionId}
        onValueChange={(id) => navigate(reportDetailPath(id))}
      >
        <SelectTrigger id="report-session" className="w-auto">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {sessions.map((session, index) => (
            <SelectItem key={session.interviewSessionId} value={session.interviewSessionId}>
              {sessionDate(session.startedAt)} · {sessions.length - index}회차
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

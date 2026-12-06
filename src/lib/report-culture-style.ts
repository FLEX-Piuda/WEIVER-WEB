import { isRecord } from '@/lib/is-record';

export function getCultureFitStyle(cultureAnalysis: unknown): string | null {
  const axis = isRecord(cultureAnalysis) ? cultureAnalysis.culture_axis : null;
  if (!isRecord(axis)) return null;

  const { x_axis: x, y_axis: y } = axis;
  if (
    typeof x !== 'number' ||
    !Number.isFinite(x) ||
    typeof y !== 'number' ||
    !Number.isFinite(y)
  ) {
    return null;
  }
  if (x >= 0) return y >= 0 ? '공격적 혁신가' : '포용적 혁신가';
  return y >= 0 ? '전략적 수호자' : '안정적 조력가';
}

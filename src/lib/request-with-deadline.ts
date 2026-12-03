/** 요청이 응답하지 않거나 호출자가 화면을 떠나도 대기 상태를 종료한다. */
export async function requestWithDeadline<T>(
  operation: (signal: AbortSignal) => Promise<T>,
  controller: AbortController,
  timeoutMs = 20_000,
): Promise<T> {
  const { signal } = controller;
  if (signal.aborted) throw signal.reason ?? new DOMException('Request aborted', 'AbortError');
  let onAbort: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason ?? new DOMException('Request aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
  });
  const timer = setTimeout(
    () => controller.abort(new DOMException('Request timed out', 'TimeoutError')),
    timeoutMs,
  );
  try {
    return await Promise.race([operation(signal), aborted]);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', onAbort);
  }
}

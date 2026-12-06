import { clearAccessToken, getAccessToken, setAccessToken } from './auth-token';
import { requestWithDeadline } from './request-with-deadline';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'https://api.weiverai.com';
const CSRF_HEADER_NAME = 'X-XSRF-TOKEN';
const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const REISSUE_PATH = '/api/auth/reissue';
const CSRF_EXCLUDED_PATHS = new Set([
  '/api/auth/applicants/signup/init',
  '/api/auth/applicants/signup/agreements',
  '/api/auth/applicants/login',
  '/api/auth/applicants/email/verify',
  '/api/auth/applicants/email/send',
  '/api/auth/applicants/password/email/send',
  '/api/auth/applicants/password/email/verify',
  '/api/auth/applicants/password',
]);
const AUTHORIZATION_EXCLUDED_PATHS = new Set([...CSRF_EXCLUDED_PATHS, REISSUE_PATH]);

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown | FormData;
  skipCsrf?: boolean;
  skipAuthorization?: boolean;
  skipAuthRetry?: boolean;
}

interface ApiResponse<TData> {
  status: string;
  code: number;
  data: TData;
  message: string;
}

interface ApiErrorResponse {
  message?: unknown;
  status?: unknown;
  errorCode?: unknown;
  code?: unknown;
}

interface CsrfData {
  csrfToken: string;
}

interface ReissueAccessTokenData {
  accessToken: string;
}

export const REISSUE_FAILED_MESSAGE = 'Access token reissue failed';

interface ApiErrorOptions {
  /** 토큰 재발급(`/api/auth/reissue`) 실패로 생긴 오류인지 여부 */
  isReissueFailure?: boolean;
}

export class ApiError extends Error {
  /** 토큰 재발급 실패 경로에서 던진 오류이면 true. HTTP 상태와 무관하게 인증 실패로 판정한다. */
  public readonly isReissueFailure: boolean;

  constructor(
    message: string,
    public readonly status: number,
    public readonly apiStatus?: string,
    public readonly code?: number,
    options: ApiErrorOptions = {},
  ) {
    super(message);
    this.name = 'ApiError';
    this.isReissueFailure = options.isReissueFailure ?? false;
  }
}

let csrfTokenPromise: Promise<string> | null = null;
let accessTokenReissuePromise: Promise<ApiResponse<ReissueAccessTokenData>> | null = null;

function isCsrfRequired(method: string) {
  return method.toUpperCase() !== 'GET';
}

function shouldSkipCsrf(path: string, skipCsrf: boolean) {
  return skipCsrf || CSRF_EXCLUDED_PATHS.has(path);
}

function shouldAttachAuthorization(path: string, skipAuthorization: boolean) {
  return !skipAuthorization && !AUTHORIZATION_EXCLUDED_PATHS.has(path);
}

function shouldRetryAuthorization(path: string, skipAuthRetry: boolean) {
  return !skipAuthRetry && !AUTHORIZATION_EXCLUDED_PATHS.has(path);
}

function getCookieValue(name: string) {
  if (typeof document === 'undefined') return null;

  return (
    document.cookie
      .split('; ')
      .find((cookie) => cookie.startsWith(`${name}=`))
      ?.split('=')
      .slice(1)
      .join('=') ?? null
  );
}

function getXsrfCookieToken() {
  const token = getCookieValue(CSRF_COOKIE_NAME);
  return token ? decodeURIComponent(token) : null;
}

async function fetchCsrfToken() {
  return requestWithDeadline(
    async (signal) => {
      const response = await fetch(`${API_BASE_URL}/api/auth/csrf`, {
        method: 'GET',
        cache: 'no-store',
        credentials: 'include',
        signal,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new ApiError('CSRF token request failed', response.status);
      }

      const result = (await response.json()) as ApiResponse<CsrfData>;
      return getXsrfCookieToken() ?? result.data.csrfToken;
    },
    new AbortController(),
    15_000,
  );
}

async function getCsrfToken() {
  const cookieToken = getXsrfCookieToken();
  if (cookieToken) return cookieToken;

  csrfTokenPromise ??= fetchCsrfToken().finally(() => {
    csrfTokenPromise = null;
  });

  return csrfTokenPromise;
}

async function fetchReissuedAccessToken() {
  return requestWithDeadline(
    async (signal) => {
      const headers = new Headers();
      headers.set(CSRF_HEADER_NAME, await getCsrfToken());
      if (signal.aborted) throw signal.reason;

      const response = await fetch(`${API_BASE_URL}${REISSUE_PATH}`, {
        method: 'POST',
        credentials: 'include',
        signal,
        headers,
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) clearAccessToken();
        throw new ApiError(REISSUE_FAILED_MESSAGE, response.status, undefined, undefined, {
          isReissueFailure: true,
        });
      }

      const result = (await response.json()) as ApiResponse<ReissueAccessTokenData>;
      if (signal.aborted) throw signal.reason;
      setAccessToken(result.data.accessToken);
      csrfTokenPromise = null;
      return result;
    },
    new AbortController(),
    15_000,
  );
}

export async function reissueAccessTokenWithRefreshCookie() {
  accessTokenReissuePromise ??= fetchReissuedAccessToken().finally(() => {
    accessTokenReissuePromise = null;
  });

  return accessTokenReissuePromise;
}

async function parseResponse<TResponse>(response: Response) {
  if (!response.ok) {
    let message = 'API request failed';
    let apiStatus: string | undefined;
    let code: number | undefined;

    try {
      const errorResponse = (await response.json()) as ApiErrorResponse;
      if (typeof errorResponse.message === 'string' && errorResponse.message.trim() !== '') {
        message = errorResponse.message;
      }
      if (typeof errorResponse.errorCode === 'string') {
        apiStatus = errorResponse.errorCode;
      } else if (typeof errorResponse.status === 'string') {
        apiStatus = errorResponse.status;
      }
      if (typeof errorResponse.code === 'number') {
        code = errorResponse.code;
      }
    } catch {
      // Keep the default message when the error response has no JSON body.
    }

    throw new ApiError(message, response.status, apiStatus, code);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return response.json() as Promise<TResponse>;
}

export async function apiRequest<TResponse>(
  path: string,
  {
    body,
    headers,
    credentials = 'include',
    skipCsrf = false,
    skipAuthorization = false,
    skipAuthRetry = false,
    ...options
  }: ApiRequestOptions = {},
): Promise<TResponse> {
  const method = options.method ?? 'GET';
  const requestHeaders = new Headers(headers);

  const isFormData = body instanceof FormData;
  if (isFormData) {
    requestHeaders.delete('Content-Type');
  } else if (body !== undefined && !requestHeaders.has('Content-Type')) {
    requestHeaders.set('Content-Type', 'application/json');
  }

  const accessToken = getAccessToken();
  if (
    accessToken &&
    shouldAttachAuthorization(path, skipAuthorization) &&
    !requestHeaders.has('Authorization')
  ) {
    requestHeaders.set('Authorization', `Bearer ${accessToken}`);
  }

  if (
    !shouldSkipCsrf(path, skipCsrf) &&
    isCsrfRequired(method) &&
    !requestHeaders.has(CSRF_HEADER_NAME)
  ) {
    requestHeaders.set(CSRF_HEADER_NAME, await getCsrfToken());
  }

  const requestBody =
    body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    method,
    credentials,
    headers: requestHeaders,
    body: requestBody,
  });

  if (response.status === 401 && shouldRetryAuthorization(path, skipAuthRetry)) {
    options.signal?.throwIfAborted();
    const reissueResponse = await reissueAccessTokenWithRefreshCookie().catch((error: unknown) => {
      options.signal?.throwIfAborted();
      const apiError = error instanceof ApiError ? error : null;
      if (apiError?.isReissueFailure) throw apiError;
      // 재발급 HTTP 응답이 없으면 최초 요청에서 확인한 401을 유지한다.
      throw new ApiError(
        REISSUE_FAILED_MESSAGE,
        apiError?.status ?? response.status,
        apiError?.apiStatus,
        apiError?.code,
        { isReissueFailure: true },
      );
    });
    const nextAccessToken = reissueResponse.data.accessToken;
    const retryHeaders = new Headers(requestHeaders);
    retryHeaders.set('Authorization', `Bearer ${nextAccessToken}`);

    const retryResponse = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      credentials,
      headers: retryHeaders,
      body: requestBody,
    });

    return parseResponse<TResponse>(retryResponse);
  }

  return parseResponse<TResponse>(response);
}

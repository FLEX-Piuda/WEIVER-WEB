import { usePreparationStore } from '@/store/preparation-store';

export type UserRole = 'APPLICANT' | 'COMPANY';

const AUTH_ROLE_STORAGE_KEY = 'weiver.auth.role';

let accessToken: string | null = null;
const roleListeners = new Set<() => void>();

function getSessionStorage() {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage;
}

function normalizeRole(role: unknown): UserRole | null {
  if (role === 'APPLICANT' || role === 'Applicant') return 'APPLICANT';
  if (role === 'COMPANY' || role === 'Company') return 'COMPANY';
  return null;
}

function setStoredAuthRole(role: UserRole | null) {
  const storage = getSessionStorage();
  if (role) storage?.setItem(AUTH_ROLE_STORAGE_KEY, role);
  else storage?.removeItem(AUTH_ROLE_STORAGE_KEY);
  for (const listener of roleListeners) listener();
}

function getStoredAuthRole() {
  return normalizeRole(getSessionStorage()?.getItem(AUTH_ROLE_STORAGE_KEY));
}

export function subscribeAuthRole(listener: () => void) {
  roleListeners.add(listener);
  return () => {
    roleListeners.delete(listener);
  };
}

export function getAccessToken() {
  return accessToken;
}

export function getAuthRole() {
  return getStoredAuthRole();
}

export function setAccessToken(token: string) {
  accessToken = token;
}

export function setAuthRole(role: UserRole) {
  setStoredAuthRole(role);
}

export function setAuthSession(token: string, role: UserRole) {
  clearPreparationSession();
  setAccessToken(token);
  setStoredAuthRole(role);
}

export function clearAccessToken() {
  accessToken = null;
  setStoredAuthRole(null);
  clearPreparationSession();
}

function clearPreparationSession() {
  try {
    usePreparationStore.getState().reset();
  } catch {
    // persist의 저장 실패와 무관하게 메모리의 임시 데이터는 이미 초기화된다.
  }
  try {
    usePreparationStore.persist.clearStorage();
  } catch {
    // 브라우저가 저장소 접근을 차단해도 인증 해제를 완료한다.
  }
}

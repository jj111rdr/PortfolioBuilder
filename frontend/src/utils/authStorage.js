const AUTH_SESSION_KEY = "portfolio-builder-auth";

export function saveAuthSession({ accessToken, refreshToken, username }) {
  sessionStorage.setItem(
    AUTH_SESSION_KEY,
    JSON.stringify({ accessToken, refreshToken, username }),
  );
}

export function getAuthSession() {
  const stored = sessionStorage.getItem(AUTH_SESSION_KEY);
  if (!stored) return null;

  try {
    return JSON.parse(stored);
  } catch {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    return null;
  }
}

export function getAccessToken() {
  return getAuthSession()?.accessToken ?? null;
}

export function getStoredUsername() {
  return getAuthSession()?.username ?? null;
}

export function clearAuthSession() {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

// ============================================================
//  AUTH SESSION STORAGE — where the logged-in user's tokens live.
//
//  NOW: sessionStorage (cleared when the browser tab closes).
//  PLANNED: httpOnly cookies set by the backend, so JavaScript can't read
//  the tokens at all (see "Decisions" in the root CLAUDE.md). When that
//  lands, most of this file goes away.
// ============================================================
import { getRoleFromToken, getUserIdFromToken } from "./jwt";

const AUTH_SESSION_KEY = "portfolio-builder-auth";

function writeSession(session) {
  sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
}

/** Called after login. userId is read from the access token (needed by /refresh-token). */
export function saveAuthSession({ accessToken, refreshToken, username }) {
  writeSession({
    accessToken,
    refreshToken,
    username,
    userId: getUserIdFromToken(accessToken),
  });
}

/** Called after a successful refresh: swap in the new pair, keep username/userId. */
export function updateAuthTokens({ accessToken, refreshToken }) {
  const session = getAuthSession();
  if (!session) return;
  writeSession({ ...session, accessToken, refreshToken });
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

/**
 * True if the logged-in user is the admin. Read from the token every time
 * (not stored separately), so it can never drift out of sync with the token.
 * UX only — the backend's [Authorize(Roles = "admin")] is the real guard.
 */
export function isAdmin() {
  const token = getAccessToken();
  return token ? getRoleFromToken(token) === "admin" : false;
}

export function clearAuthSession() {
  sessionStorage.removeItem(AUTH_SESSION_KEY);
}

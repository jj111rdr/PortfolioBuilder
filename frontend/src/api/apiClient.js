// ============================================================
//  API CLIENT — shared plumbing for every call to the backend.
//
//  authFetch() is the important one. Access tokens live only 15 minutes,
//  so a request can fail with 401 just because time passed. Instead of
//  making the user log in again, authFetch:
//     1. sends the request with the current access token
//     2. on 401: asks /refresh-token for a new pair, saves it
//     3. retries the request ONCE with the new token
//     4. if the refresh fails too (refresh token expired after 1 day,
//        or already used): clears the session and throws a
//        SessionExpiredError, so the page can send the user to /login.
//
//  (C# analogy: a DelegatingHandler on HttpClient that retries on 401.)
// ============================================================
import { refreshTokens } from "./authApi";
import {
  clearAuthSession,
  getAuthSession,
  updateAuthTokens,
} from "../utils/authStorage";

export const API_BASE = import.meta.env.VITE_API_BASE_URL;

/** An error whose message is safe to show the user, plus the HTTP status. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Thrown when the user must log in again. Pages check `err instanceof SessionExpiredError`. */
export class SessionExpiredError extends ApiError {
  constructor() {
    super("Your session has expired. Please log in again.", 401);
    this.name = "SessionExpiredError";
  }
}

/** Turns an error response into a readable message (plain text or ProblemDetails JSON). */
export async function readError(response, fallback) {
  const text = await response.text();
  if (!text) return fallback;

  try {
    const problem = JSON.parse(text);
    return problem.detail || problem.title || fallback;
  } catch {
    return text;
  }
}

/** fetch() that turns "server unreachable" into a friendly ApiError. */
export async function safeFetch(url, options) {
  try {
    return await fetch(url, options);
  } catch {
    throw new ApiError("Network error. Please try again later.", 0);
  }
}

// If two requests hit a 401 at the same moment, they must SHARE one refresh.
// The backend rotates refresh tokens, so a second refresh using the old token
// would fail and log the user out. This variable holds the in-flight refresh.
let refreshInFlight = null;

async function refreshSession() {
  const session = getAuthSession();
  if (!session?.refreshToken || !session?.userId) return false;

  try {
    const tokens = await refreshTokens({
      userId: session.userId,
      refreshToken: session.refreshToken,
    });
    updateAuthTokens(tokens);
    return true;
  } catch {
    return false;
  }
}

function refreshOnce() {
  if (!refreshInFlight) {
    // .finally() resets it so the NEXT expiry (15 min later) can refresh again.
    refreshInFlight = refreshSession().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * fetch() for [Authorize] endpoints. Adds the Bearer token and handles refresh.
 * @param {string} path     e.g. "/api/Portfolio/EditPortfolio"
 * @param {RequestInit} options  normal fetch options (method, body, headers…)
 * @returns {Promise<Response>}  any non-401 response — callers still check response.ok
 */
export async function authFetch(path, options = {}) {
  const session = getAuthSession();
  if (!session?.accessToken) throw new SessionExpiredError();

  const send = (accessToken) =>
    safeFetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...options.headers, Authorization: `Bearer ${accessToken}` },
    });

  const response = await send(session.accessToken);
  if (response.status !== 401) return response;

  // 401 → the access token probably expired. Try to refresh, then retry once.
  const refreshed = await refreshOnce();
  if (!refreshed) {
    clearAuthSession();
    throw new SessionExpiredError();
  }

  const retry = await send(getAuthSession().accessToken);
  if (retry.status === 401) {
    clearAuthSession();
    throw new SessionExpiredError();
  }
  return retry;
}

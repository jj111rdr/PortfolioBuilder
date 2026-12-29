// ============================================================
//  API CLIENT — shared plumbing for every call to the backend.
//
//  HOW LOGIN WORKS NOW (cookies):
//  The backend puts the access + refresh tokens in httpOnly cookies. The
//  browser stores them and attaches them to every request to our own site
//  automatically — and JavaScript can NEVER read them. So this file holds no
//  tokens at all. (An XSS bug can't steal what JS can't see.)
//
//  Because cookies are sent automatically, a malicious site could try to make
//  the browser send a request for you (CSRF). Two defences:
//    1. the cookies are SameSite=Strict (not sent from other sites), and
//    2. every POST/PUT/DELETE/PATCH must carry a CSRF token in the
//       X-XSRF-TOKEN header. We read it from the XSRF-TOKEN cookie — a
//       cookie that IS readable, on purpose. Another site can't read OUR
//       cookies, so it can't copy the token into the header.
//
//  authFetch() is the important one:
//     1. sends the request (cookies go along by themselves)
//     2. on 401 (access token expired after 15 min): asks /refresh-token
//        for new cookies, then retries ONCE
//     3. if the refresh fails too: tells the app the session is over and
//        throws SessionExpiredError, so the page can send the user to /login
//     4. on "403 CSRF validation failed.": fetches a fresh CSRF token and
//        retries ONCE
//
//  (C# analogy: a DelegatingHandler on HttpClient that retries on 401.)
// ============================================================

// Empty in dev ("" → relative URLs like "/api/...", which the Vite proxy
// forwards). Production can set a different base later.
export const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

// ⚠️ Capital "A": the refresh cookie is scoped to Path=/api/Authentication
// and cookie paths are CASE-SENSITIVE. "/api/authentication" would not get it.
const AUTH = "/api/Authentication";

/** An error whose message is safe to show the user, plus the HTTP status. */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** Thrown when the user must log in again. Pages check `err.name === "SessionExpiredError"`. */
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
    // ProblemDetails (e.g. a model-binding error) — or a JSON string.
    return (typeof problem === "string" ? problem : problem.detail || problem.title) || fallback;
  } catch {
    return text; // the backend's normal error body: plain text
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

// ---- Session-expired notification ----
// The logged-in user lives in React state (AuthProvider). This plain JS file
// can't touch React state, so AuthProvider registers a callback here instead.
let onSessionExpired = () => {};

/** Called once by AuthProvider: "tell me when the session dies". */
export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

function sessionOver() {
  onSessionExpired();
  return new SessionExpiredError();
}

// ---- CSRF ----

/** Reads the readable XSRF-TOKEN cookie and returns it as a header object. */
function csrfHeader() {
  const raw = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("XSRF-TOKEN="))
    ?.split("=")[1];
  return raw ? { "X-XSRF-TOKEN": decodeURIComponent(raw) } : {};
}

/**
 * GET /api/Authentication/CSRF — the backend sets the XSRF-TOKEN cookie.
 * The token is tied to the logged-in user, so call this AFTER login
 * (or after /me confirms we're logged in). Failures are ignored: the next
 * POST will get a 403 and authFetch will try again.
 */
export async function fetchCsrfToken() {
  try {
    await fetch(`${API_BASE}${AUTH}/CSRF`);
  } catch {
    // ignore — see above
  }
}

const MUTATING = ["POST", "PUT", "DELETE", "PATCH"];

async function isCsrfFailure(response) {
  if (response.status !== 403) return false;
  // .clone(): a body can only be read once; keep the original readable for the caller.
  return (await response.clone().text()).includes("CSRF validation failed");
}

// ---- Refresh ----

// If two requests hit a 401 at the same moment, they must SHARE one refresh.
// The backend rotates refresh tokens, so a second refresh using the old cookie
// would fail and log the user out. This variable holds the in-flight refresh.
let refreshInFlight = null;

async function refreshSession() {
  try {
    // No body: the browser attaches the refresh_token cookie itself.
    const response = await fetch(`${API_BASE}${AUTH}/refresh-token`, { method: "POST" });
    return response.ok;
  } catch {
    return false;
  }
}

/** Shared by authFetch and AuthProvider (restoring a session on page load). */
export function refreshOnce() {
  if (!refreshInFlight) {
    // .finally() resets it so the NEXT expiry (15 min later) can refresh again.
    refreshInFlight = refreshSession().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/**
 * fetch() for [Authorize] endpoints. Cookies authenticate it; this adds the
 * CSRF header and handles refresh.
 * @param {string} path     e.g. "/api/Portfolio/EditPortfolio"
 * @param {RequestInit} options  normal fetch options (method, body, headers…)
 * @returns {Promise<Response>}  any non-401 response — callers still check response.ok
 */
export async function authFetch(path, options = {}) {
  const mutating = MUTATING.includes((options.method ?? "GET").toUpperCase());

  // Re-reads the CSRF cookie on every attempt, so a retry uses the fresh one.
  const send = () =>
    safeFetch(`${API_BASE}${path}`, {
      ...options,
      headers: { ...options.headers, ...(mutating ? csrfHeader() : {}) },
    });

  let response = await send();

  // 401 → the access cookie probably expired. Refresh, then retry once.
  if (response.status === 401) {
    if (!(await refreshOnce())) throw sessionOver();
    response = await send();
    if (response.status === 401) throw sessionOver();
  }

  // Missing/stale CSRF token (e.g. cookie cleared) → get a new one, retry once.
  if (mutating && (await isCsrfFailure(response))) {
    await fetchCsrfToken();
    response = await send();
  }

  return response;
}

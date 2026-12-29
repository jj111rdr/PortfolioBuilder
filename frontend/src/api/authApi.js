// ============================================================
//  AUTH API — the ONLY place the frontend talks to
//  /api/Authentication on the backend.
//
//  Pages import these functions and never call fetch() themselves
//  (same idea as the backend: controllers call services, never the DB).
//
//  Contract the pages rely on:
//    - on success: resolve (return) the result
//    - on failure: throw an ApiError whose .message is safe to show the
//      user and whose .status is the HTTP status (e.g. 403 = unconfirmed)
//
//  No tokens anywhere: login makes the backend set httpOnly cookies, and
//  the browser handles them from then on (see apiClient.js).
// ============================================================
import { API_BASE, ApiError, readError, refreshOnce, safeFetch } from "./apiClient";

// Capital "A" matters — see the note in apiClient.js.
const AUTH = "/api/Authentication";

/** POST a JSON body to a PUBLIC auth endpoint (no login, no CSRF needed). */
async function postPublic(path, body, fallbackError) {
  const response = await safeFetch(`${API_BASE}${AUTH}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new ApiError(await readError(response, fallbackError), response.status);
  }
  return response;
}

/**
 * POST /login — on success the backend sets the auth cookies.
 * @param {{ username: string, password: string }} credentials
 * @returns {Promise<{ username: string }>}
 * Errors: 401 "Invalid username or password.", 403 = email not confirmed yet.
 */
export async function loginUser(credentials) {
  const response = await postPublic("login", credentials, "Could not log in.");
  return response.json();
}

/**
 * GET /me — who is logged in, according to the cookie.
 * @returns {Promise<{ username: string, role: string } | null>} null = not logged in
 */
export async function getMe() {
  const url = `${API_BASE}${AUTH}/me`;
  let response = await safeFetch(url);

  // 401: either never logged in, or the 15-min access cookie expired while
  // the 1-day refresh cookie is still good. Try one refresh to tell them apart.
  // (Not authFetch: a visitor who was never logged in must NOT trigger the
  // "your session expired" flow.)
  if (response.status === 401) {
    if (!(await refreshOnce())) return null; // simply not logged in
    response = await safeFetch(url);
  }

  return response.ok ? response.json() : null;
}

/** POST /logout — revokes the refresh token in the DB and clears the cookies. */
export async function logoutUser() {
  try {
    await safeFetch(`${API_BASE}${AUTH}/logout`, { method: "POST" });
  } catch {
    // Even if this fails, the app forgets the user locally.
  }
}

/**
 * POST /create-user — does NOT log in: the account must confirm its email first.
 * @returns {Promise<string>} the backend's message ("Account created… check your email…")
 * Errors: 409 + reason (e.g. "This username is already taken."), 400 bad input.
 */
export async function registerUser(newUser) {
  const response = await postPublic("create-user", newUser, "Could not create the account.");
  return response.text();
}

/**
 * POST /confirm-email { token } — the token comes from the emailed link.
 * @returns {Promise<string>} success message. Errors: 400 invalid/expired link.
 */
export async function confirmEmail(token) {
  const response = await postPublic("confirm-email", { token }, "Could not confirm your email.");
  return response.text();
}

/** POST /resend-confirmation { email } — always the same generic answer (anti-enumeration). */
export async function resendConfirmation(email) {
  const response = await postPublic(
    "resend-confirmation",
    { email },
    "Could not send the email. Please try again later.",
  );
  return response.text();
}

/** POST /forgot-password { email } — always the same generic answer (anti-enumeration). */
export async function forgotPassword(email) {
  const response = await postPublic(
    "forgot-password",
    { email },
    "Could not send the email. Please try again later.",
  );
  return response.text();
}

/**
 * POST /reset-password { token, newPassword }
 * Errors: 400 + plain text (invalid/expired link, or a weak/compromised password).
 */
export async function resetPassword(token, newPassword) {
  const response = await postPublic(
    "reset-password",
    { token, newPassword },
    "Could not reset your password.",
  );
  return response.text();
}

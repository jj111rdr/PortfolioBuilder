// ============================================================
//  AUTH API — the ONLY place the frontend talks to
//  /api/Authentication on the backend.
//
//  Pages import these functions and never call fetch() themselves
//  (same idea as the backend: controllers call services, never the DB).
//
//  Contract the pages rely on:
//    - on success: resolve (return) the result
//    - on failure: throw an Error whose .message is safe to show the user
//
// ============================================================
const API_BASE = import.meta.env.VITE_API_BASE_URL;

async function postJsonForUser(path, body) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Network error. Please try again later.");
  }

  if (!response.ok) {
    const text = await response.text();
    const isJson = text.trim().startsWith("{");
    throw new Error(
      !isJson && text ? text : "An error occurred. Please check the details.",
    );
  }

  return response;
}

/**
 * POST /api/Authentication/login
 * @param {{ username: string, password: string }} credentials  — matches LoginUserDto
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}  — TokenResponseDto
 *
 * Backend responses: 200 + tokens, or 401 + "Invalid username or password." (plain text).
 */

export async function loginUser(credentials) {
  const response = await postJsonForUser(
    "/api/Authentication/login",
    credentials,
  );

  // { accessToken, refreshToken }
  return response.json();
}

/**
 * POST /api/Authentication/create-user
 * @param {{
 *   firstName: string, lastName: string, dateOfBirth: string,   // "YYYY-MM-DD"
 *   gender: "Male" | "Female" | "Prefer not to say",
 *   email: string, username: string, password: string
 * }} newUser  — matches CreateUserDto
 * @returns {Promise<string>}  — the success message
 *
 * Backend responses: 200 + message, or 409 + reason (plain text, e.g. "This username is
 * already taken."), or 400 + a JSON ProblemDetails if the body can't be bound
 * (e.g. a malformed date).
 */
export async function registerUser(newUser) {
  const response = await postJsonForUser(
    "/api/Authentication/create-user",
    newUser,
  );
  return response.text();
}

/**
 * POST /api/Authentication/refresh-token
 * @param {{ userId: string, refreshToken: string }} request  — matches RefreshTokenRequestDto
 * @returns {Promise<{ accessToken: string, refreshToken: string }>}  — a NEW pair
 *
 * The backend ROTATES the refresh token: the old one stops working the moment
 * this succeeds, so the caller must save the new pair straight away.
 * Backend responses: 200 + tokens, or 400 "Invalid refresh token." (expired/reused).
 * Normally only apiClient.js calls this — pages don't.
 */
export async function refreshTokens(request) {
  const response = await postJsonForUser(
    "/api/Authentication/refresh-token",
    request,
  );
  return response.json();
}

// ============================================================
//  AUTH PROVIDER — holds "who is logged in" for the whole app.
//
//  What's stored: only { username, role } — nothing secret. The real proof
//  of login is the httpOnly cookie, which JavaScript can't read. So this
//  state lives in MEMORY only; a page reload wipes it, and on start-up we
//  simply ask the backend again: GET /api/Authentication/me.
//
//  React idea — CONTEXT: normally data flows parent → child through props.
//  Context lets ANY component deep in the tree read a value without passing
//  it through every level. <AuthProvider> wraps the app (see main.jsx);
//  components call useAuth() to read it.
// ============================================================
import { useEffect, useState } from "react";
import { getMe, loginUser, logoutUser } from "../api/authApi";
import { fetchCsrfToken, setSessionExpiredHandler } from "../api/apiClient";
import { AuthContext } from "./authContext";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);         // { username, role } or null
  const [checking, setChecking] = useState(true); // true until the first /me answers
  const [expired, setExpired] = useState(false);  // the session died while using the app

  // On app start: are we already logged in (cookie from an earlier visit)?
  useEffect(() => {
    // If any API call later finds the session is over, forget the user.
    // Protected routes (RequireAuth) then send them to /login.
    setSessionExpiredHandler(() => {
      setUser(null);
      setExpired(true);
    });

    let cancelled = false;
    getMe()
      .then(async (me) => {
        // The CSRF token is tied to the user, so fetch it once we know who that is.
        if (me) await fetchCsrfToken();
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        // Backend unreachable: treat as logged out; pages show their own errors.
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  /** Log in, then learn the role from /me. Throws ApiError (401 / 403 unconfirmed). */
  async function login(username, password) {
    await loginUser({ username, password }); // sets the cookies
    const me = await getMe();
    if (!me) throw new Error("Logged in, but the session could not be read. Please try again.");
    await fetchCsrfToken(); // AFTER login — the token is bound to this user
    setUser(me);
    setExpired(false);
    return me;
  }

  async function logout() {
    await logoutUser();
    setUser(null);
    setExpired(false);
  }

  const value = {
    user,
    checking,
    expired,
    isAdmin: user?.role === "admin", // UX only — the server's [Authorize(Roles)] decides
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

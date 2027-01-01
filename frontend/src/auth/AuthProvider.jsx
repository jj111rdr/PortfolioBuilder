// ============================================================
//  AUTH PROVIDER — holds "who is logged in" for the whole app.
//
//  What's stored: only { username, role } — nothing secret. The real proof
//  of login is the httpOnly cookie, which JavaScript can't read. So this
//  state lives in MEMORY only; a page reload wipes it, and we simply ask the
//  backend again: GET /api/Authentication/me.
//
//  WHEN we ask: only when a page actually needs to know (checkSession(), called
//  by RequireAuth on /build, /build/edit, /admin). Public pages (home, share
//  pages, login, signup) never ask, so an anonymous visitor doesn't trigger a
//  pointless /me + /refresh-token pair (two 401s in the console on every view).
//
//  React idea — CONTEXT: normally data flows parent → child through props.
//  Context lets ANY component deep in the tree read a value without passing
//  it through every level. <AuthProvider> wraps the app (see main.jsx);
//  components call useAuth() to read it.
// ============================================================
import { useCallback, useEffect, useRef, useState } from "react";
import { getMe, loginUser, logoutUser } from "../api/authApi";
import { fetchCsrfToken, setSessionExpiredHandler } from "../api/apiClient";
import { AuthContext } from "./authContext";

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);         // { username, role } or null
  const [checking, setChecking] = useState(true); // true until the first /me answers
  const checkStarted = useRef(false);             // useRef: a value that survives re-renders
                                                  // without causing one when it changes
  const [expired, setExpired] = useState(false);  // the session died while using the app

  // If any API call later finds the session is over, forget the user.
  // Protected routes (RequireAuth) then send them to /login.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setExpired(true);
    });
  }, []);

  // "Are we already logged in (cookie from an earlier visit)?" Asked at most
  // once per page load, and only when a page calls this.
  // useCallback keeps the SAME function between renders, so RequireAuth's
  // useEffect (which lists it as a dependency) doesn't re-run for nothing.
  const checkSession = useCallback(() => {
    if (checkStarted.current) return; // already asked (or already logged in)
    checkStarted.current = true;

    getMe()
      .then(async (me) => {
        // The CSRF token is tied to the user, so fetch it once we know who that is.
        if (me) await fetchCsrfToken();
        setUser(me);
      })
      .catch(() => {
        // Backend unreachable: treat as logged out; pages show their own errors.
      })
      .finally(() => setChecking(false));
  }, []);

  /** Log in, then learn the role from /me. Throws ApiError (401 / 403 unconfirmed). */
  async function login(username, password) {
    await loginUser({ username, password }); // sets the cookies
    const me = await getMe();
    if (!me) throw new Error("Logged in, but the session could not be read. Please try again.");
    await fetchCsrfToken(); // AFTER login — the token is bound to this user
    setUser(me);
    setExpired(false);
    checkStarted.current = true; // we know who's logged in now: no need to ask /me again
    setChecking(false);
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
    checkSession,
    expired,
    isAdmin: user?.role === "admin", // UX only — the server's [Authorize(Roles)] decides
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

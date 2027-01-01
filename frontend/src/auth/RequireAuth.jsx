// Route guard: wraps a page that needs a logged-in user (see App.jsx).
//
//   <RequireAuth><BuildPortfolioPage /></RequireAuth>
//   <RequireAuth adminOnly><AdminPage /></RequireAuth>
//
// It is also what STARTS the "who am I?" check (checkSession): only protected
// pages need it, so public pages never call /me.
//
// While the app is still asking /me "who am I?", show a short loading line —
// redirecting then would bounce a logged-in user to /login on every reload.
// This is UX only: the backend checks every request on its own.
import { useEffect } from "react";
import { Navigate } from "react-router";
import { useAuth } from "./useAuth";
import "./RequireAuth.css";

export default function RequireAuth({ adminOnly = false, children }) {
  const { user, checking, checkSession, expired, isAdmin } = useAuth();

  // Runs after the first render: ask the backend once (no-op if already known).
  useEffect(() => {
    checkSession();
  }, [checkSession]);

  if (checking) return <p className="require-auth__loading">Loading…</p>;

  if (!user) {
    // <Navigate> = a redirect you can render. replace: don't keep this page in history.
    return <Navigate to="/login" replace state={expired ? { sessionExpired: true } : undefined} />;
  }

  if (adminOnly && !isAdmin) return <Navigate to="/build" replace />;

  return children;
}

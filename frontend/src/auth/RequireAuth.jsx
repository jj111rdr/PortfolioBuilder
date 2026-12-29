// Route guard: wraps a page that needs a logged-in user (see App.jsx).
//
//   <RequireAuth><BuildPortfolioPage /></RequireAuth>
//   <RequireAuth adminOnly><AdminPage /></RequireAuth>
//
// While the app is still asking /me "who am I?", show a short loading line —
// redirecting then would bounce a logged-in user to /login on every reload.
// This is UX only: the backend checks every request on its own.
import { Navigate } from "react-router";
import { useAuth } from "./useAuth";
import "./RequireAuth.css";

export default function RequireAuth({ adminOnly = false, children }) {
  const { user, checking, expired, isAdmin } = useAuth();

  if (checking) return <p className="require-auth__loading">Loading…</p>;

  if (!user) {
    // <Navigate> = a redirect you can render. replace: don't keep this page in history.
    return <Navigate to="/login" replace state={expired ? { sessionExpired: true } : undefined} />;
  }

  if (adminOnly && !isAdmin) return <Navigate to="/build" replace />;

  return children;
}

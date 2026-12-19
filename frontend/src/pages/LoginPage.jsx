// Login page ("/login"). Collects username + password and hands them to
// loginUser() in src/api/authApi.js — this page never calls the backend directly.
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import FormField from "../components/auth/FormField";
import { loginUser } from "../api/authApi";
import { isAdmin, saveAuthSession } from "../utils/authStorage";

export default function LoginPage() {
  const navigate = useNavigate();

  // If we arrived here straight after signing up, SignupPage passed the new
  // username along (see navigate("/login", { state }) in SignupPage.jsx).
  const location = useLocation();
  const justRegistered = location.state?.justRegistered;
  // …or we were sent here because the login expired (see api/apiClient.js).
  const sessionExpired = location.state?.sessionExpired;

  // "Controlled inputs": React state is the single source of truth for what's
  // in each box. Typing calls setUsername/setPassword, which re-renders.
  const [username, setUsername] = useState(justRegistered ?? "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    // A <form> normally reloads the page on submit — stop that, we handle it in JS.
    event.preventDefault();
    setError("");

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setSubmitting(true);
    try {
      // `await` pauses here until the server answers (like C#'s await).
      const tokens = await loginUser({ username: username.trim(), password });
      saveAuthSession({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        username: username.trim(),
      });
      // ONE login for everyone — the role inside the token decides where to go.
      //   admin -> the users list
      //   user  -> /build (shows their portfolio, or the CV upload if they have none)
      navigate(isAdmin() ? "/admin" : "/build");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to edit your portfolio."
      footer={
        <>
          New here? <Link to="/signup">Sign up</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {justRegistered && !error && (
          <p className="auth-alert auth-alert--success">
            Account created! Log in to get started.
          </p>
        )}
        {sessionExpired && !error && (
          <p className="auth-alert auth-alert--error">
            Your session expired. Please log in again.
          </p>
        )}
        {error && <p className="auth-alert auth-alert--error" role="alert">{error}</p>}

        <FormField label="Username" htmlFor="login-username">
          <input
            id="login-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </FormField>

        <FormField label="Password" htmlFor="login-password">
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>
    </AuthLayout>
  );
}

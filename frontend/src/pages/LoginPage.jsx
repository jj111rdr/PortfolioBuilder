// Login page ("/login"). Collects username + password and hands them to
// login() from useAuth() — this page never calls the backend directly.
//
// ONE login for everyone. After login, /me tells us the role:
//   admin -> /admin (the users list)
//   user  -> /build (their portfolio, or the CV upload if they have none)
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import FormField from "../components/auth/FormField";
import PasswordInput from "../components/auth/PasswordInput";
import ResendConfirmationForm from "../components/auth/ResendConfirmationForm";
import { useAuth } from "../auth/useAuth";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();

  // Why we were sent here (RequireAuth / ResetPasswordPage pass this along).
  const location = useLocation();
  const sessionExpired = location.state?.sessionExpired;
  const passwordReset = location.state?.passwordReset;

  // "Controlled inputs": React state is the single source of truth for what's
  // in each box. Typing calls setUsername/setPassword, which re-renders.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false); // got a 403
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    // A <form> normally reloads the page on submit — stop that, we handle it in JS.
    event.preventDefault();
    setError("");
    setNeedsConfirmation(false);

    if (!username.trim() || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setSubmitting(true);
    try {
      // `await` pauses here until the server answers (like C#'s await).
      const me = await login(username.trim(), password);
      navigate(me.role === "admin" ? "/admin" : "/build");
    } catch (err) {
      setError(err.message); // the backend's own text, e.g. "Invalid username or password."
      // 403 = right password, but the email isn't confirmed yet.
      if (err.status === 403) setNeedsConfirmation(true);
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
        {passwordReset && !error && (
          <p className="auth-alert auth-alert--success">
            Your password was reset. Log in with your new password.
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
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <Link to="/forgot-password" className="auth-inline-link">Forgot password?</Link>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Logging in…" : "Log in"}
        </button>
      </form>

      {/* Only after a 403: let them ask for a fresh confirmation link. */}
      {needsConfirmation && <ResendConfirmationForm />}
    </AuthLayout>
  );
}

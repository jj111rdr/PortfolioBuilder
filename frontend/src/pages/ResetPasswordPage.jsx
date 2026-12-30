// "/reset-password?token=…" — step 2 of a password reset (the emailed link).
//
// The user picks a new password; we send it with the token from the URL to
// POST /api/Authentication/reset-password. The backend checks the token
// (single-use, 15 minutes) and the same password rules as sign-up, then
// logs the user out everywhere — so afterwards they simply log in fresh.
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import FormField from "../components/auth/FormField";
import PasswordInput from "../components/auth/PasswordInput";
import PasswordChecklist from "../components/auth/PasswordChecklist";
import { resetPassword } from "../api/authApi";
import { PASSWORD_RULES } from "../utils/signupValidation";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const token = params.get("token");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!token) {
    return (
      <AuthLayout
        title="Invalid reset link"
        subtitle="This link is missing its code. Ask for a new one."
        footer={<Link to="/login">Back to login</Link>}
      >
        <Link to="/forgot-password" className="auth-link-button">Send me a new link</Link>
      </AuthLayout>
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    // Quick checks here for a friendly message; the backend checks again.
    if (!PASSWORD_RULES.every((rule) => rule.test(password))) {
      setError("Your new password doesn't meet all the requirements.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(token, password);
      // LoginPage shows "Your password was reset" when it sees this flag.
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (err) {
      // e.g. "invalid or expired link", or a password found in a data breach
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Set a new password"
      subtitle="Choose a strong password you don't use anywhere else."
      footer={<Link to="/forgot-password">Need a new link?</Link>}
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {error && <p className="auth-alert auth-alert--error" role="alert">{error}</p>}

        <FormField label="New password" htmlFor="reset-password">
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            aria-describedby="reset-password-rules"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </FormField>
        <PasswordChecklist id="reset-password-rules" password={password} />

        <FormField label="Confirm new password" htmlFor="reset-confirm">
          <PasswordInput
            id="reset-confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </FormField>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Saving…" : "Set new password"}
        </button>
      </form>
    </AuthLayout>
  );
}

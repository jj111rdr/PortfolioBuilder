// "/forgot-password" — step 1 of a password reset: ask for the email.
//
// The backend ALWAYS answers with the same message, whether or not an account
// uses that email. Otherwise anyone could type emails here to find out who
// has an account ("account enumeration"). So we always show that message.
import { useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import FormField from "../components/auth/FormField";
import { forgotPassword } from "../api/authApi";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);
    try {
      await forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err.message); // e.g. network error — NOT "no such email"
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to set a new one."
      footer={<Link to="/login">Back to login</Link>}
    >
      {sent ? (
        <div className="auth-form">
          <p className="auth-alert auth-alert--success">
            If an account with that email exists, we've sent a password reset link.
            Check your inbox and spam folder. The link is valid for 15 minutes.
          </p>
        </div>
      ) : (
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error && <p className="auth-alert auth-alert--error" role="alert">{error}</p>}

          <FormField label="Email" htmlFor="forgot-email">
            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </FormField>

          <button type="submit" className="auth-submit" disabled={submitting}>
            {submitting ? "Sending…" : "Send reset link"}
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

// "Resend confirmation email" — a small email form used on the Login page
// (after a 403 "please confirm your email") and on /confirm-email (when a
// link is invalid or expired).
//
// The backend ALWAYS answers with the same generic message, whether or not
// the email exists — so nobody can use this form to find out who has an
// account ("anti-enumeration"). We just show that message.
import { useState } from "react";
import FormField from "./FormField";
import { resendConfirmation } from "../../api/authApi";

export default function ResendConfirmationForm({ initialEmail = "" }) {
  const [email, setEmail] = useState(initialEmail);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSending(true);
    try {
      setMessage(await resendConfirmation(email.trim()));
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    // A separate <form>: it must NOT be nested inside the login form.
    <form className="auth-form auth-resend" onSubmit={handleSubmit} noValidate>
      {message && <p className="auth-alert auth-alert--success">{message}</p>}
      {error && <p className="auth-alert auth-alert--error" role="alert">{error}</p>}

      <FormField label="Your email" htmlFor="resend-email">
        <input
          id="resend-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormField>

      <button type="submit" className="auth-submit" disabled={sending}>
        {sending ? "Sending…" : "Resend confirmation email"}
      </button>
    </form>
  );
}

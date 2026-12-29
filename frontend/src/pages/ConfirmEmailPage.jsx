// "/confirm-email?token=…" — where the sign-up email's link lands.
//
// On arrival we send the token to POST /api/Authentication/confirm-email
// EXACTLY ONCE. The token is single-use, so a second call would fail and
// show "invalid link" to someone whose email was just confirmed.
//
// Why that needs care: in development React's <StrictMode> runs every effect
// TWICE (mount → unmount → mount) to help find bugs. A useRef flag survives
// that remount, so the second run sees "already started" and does nothing.
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import ResendConfirmationForm from "../components/auth/ResendConfirmationForm";
import { confirmEmail } from "../api/authApi";

export default function ConfirmEmailPage() {
  // useSearchParams = the "?token=…" part of the URL.
  const [params] = useSearchParams();
  const token = params.get("token");

  // "checking" → "confirmed" | "failed". No token = failed straight away.
  const [status, setStatus] = useState(token ? "checking" : "failed");
  const [message, setMessage] = useState(token ? "" : "This confirmation link is invalid.");
  const started = useRef(false);

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;

    confirmEmail(token)
      .then((text) => {
        setStatus("confirmed");
        setMessage(text);
      })
      .catch((err) => {
        setStatus("failed");
        setMessage(err.message);
      });
  }, [token]);

  if (status === "checking") {
    return (
      <AuthLayout title="Confirming your email…" subtitle="This only takes a moment." />
    );
  }

  if (status === "confirmed") {
    return (
      <AuthLayout title="Email confirmed" subtitle="Your account is ready.">
        <div className="auth-form">
          <p className="auth-alert auth-alert--success">{message}</p>
          <Link to="/login" className="auth-link-button">Go to login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Couldn't confirm your email"
      subtitle="Links expire after 24 hours and work only once. Get a new one below."
      footer={<Link to="/login">Back to login</Link>}
    >
      <div className="auth-form">
        <p className="auth-alert auth-alert--error" role="alert">{message}</p>
      </div>
      <ResendConfirmationForm />
    </AuthLayout>
  );
}

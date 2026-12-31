// Sign-up page ("/signup"). Fields match the backend's CreateUserDto, plus a
// "confirm password" box that only exists here (it's never sent to the server).
import { useState } from "react";
import { Link } from "react-router";
import AuthLayout from "../components/auth/AuthLayout";
import FormField from "../components/auth/FormField";
import PasswordInput from "../components/auth/PasswordInput";
import { registerUser } from "../api/authApi";
import PasswordChecklist from "../components/auth/PasswordChecklist";
import { GENDERS, todayIso, validateSignup } from "../utils/signupValidation";
import "./SignupPage.css";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  gender: "",
  email: "",
  username: "",
  password: "",
  confirmPassword: "",
};

export default function SignupPage() {
  // One state object for the whole form instead of eight useState calls.
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  // Set after a successful sign-up: the backend's "check your email" message.
  const [successMessage, setSuccessMessage] = useState("");

  // Shared change handler: every input has a `name` matching a key in `form`,
  // so one function can update any field. `...form` copies the old values,
  // then [name]: value overwrites just the one that changed.
  function handleChange(event) {
    const { name, value } = event.target;
    setForm({ ...form, [name]: value });
    // Clear that field's error as soon as the user starts fixing it.
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const found = validateSignup(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return; // stop: show the field errors

    setSubmitting(true);
    try {
      // Send exactly what CreateUserDto expects — no confirmPassword.
      const message = await registerUser({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        dateOfBirth: form.dateOfBirth,
        gender: form.gender,
        email: form.email.trim(),
        username: form.username,
        password: form.password,
      });
      // NOT logged in yet: the account must confirm its email first.
      setSuccessMessage(message);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (successMessage) {
    return (
      <AuthLayout title="Check your email" subtitle="One last step before you can log in.">
        {/* .auth-form = the same spaced column the forms use */}
        <div className="auth-form">
          <p className="auth-alert auth-alert--success">{successMessage}</p>
          <p>
            Open the link in the email to confirm your address. It's valid for 24 hours
            — check your spam folder if you can't find it.
          </p>
          <Link to="/login" className="auth-link-button">Go to login</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      wide
      title="Create your account"
      subtitle="Sign up, upload your CV, and get a portfolio in minutes."
      footer={
        <>
          Already have an account? <Link to="/login">Log in</Link>
        </>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {serverError && (
          <p className="auth-alert auth-alert--error" role="alert">{serverError}</p>
        )}

        <div className="signup__row">
          <FormField label="First name" htmlFor="firstName" error={errors.firstName}>
            <input id="firstName" name="firstName" type="text" autoComplete="given-name"
              value={form.firstName} onChange={handleChange} />
          </FormField>
          <FormField label="Last name" htmlFor="lastName" error={errors.lastName}>
            <input id="lastName" name="lastName" type="text" autoComplete="family-name"
              value={form.lastName} onChange={handleChange} />
          </FormField>
        </div>

        <div className="signup__row">
          <FormField label="Date of birth" htmlFor="dateOfBirth" error={errors.dateOfBirth}>
            <input id="dateOfBirth" name="dateOfBirth" type="date" autoComplete="bday"
              max={todayIso()} value={form.dateOfBirth} onChange={handleChange} />
          </FormField>
          <FormField label="Gender" htmlFor="gender" error={errors.gender}>
            <select id="gender" name="gender" value={form.gender} onChange={handleChange}>
              <option value="" disabled>Select…</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </FormField>
        </div>

        <FormField label="Email" htmlFor="email" error={errors.email}>
          <input id="email" name="email" type="email" autoComplete="email"
            value={form.email} onChange={handleChange} />
        </FormField>

        <FormField
          label="Username"
          htmlFor="username"
          error={errors.username}
          hint={`Your portfolio link: ${window.location.host}/PortfolioBuilder/${form.username || "username"}`}
        >
          <input id="username" name="username" type="text" autoComplete="username"
            maxLength={39} value={form.username} onChange={handleChange} />
        </FormField>

        <FormField label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput id="password" name="password" autoComplete="new-password"
            aria-describedby="password-rules" value={form.password} onChange={handleChange} />
        </FormField>

        <PasswordChecklist id="password-rules" password={form.password} />

        <FormField label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword}>
          <PasswordInput id="confirmPassword" name="confirmPassword"
            autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} />
        </FormField>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Creating account…" : "Sign up"}
        </button>
      </form>
    </AuthLayout>
  );
}

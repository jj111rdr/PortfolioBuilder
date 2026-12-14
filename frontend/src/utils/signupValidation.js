// ============================================================
//  SIGN-UP VALIDATION — mirrors the backend rules in
//  AuthenticationService.CreateUserAsync and the Users table CHECKs.
//
//  This is for a fast, friendly UX only. The BACKEND is still the real
//  gatekeeper: anyone can bypass browser code, so never rely on this alone.
// ============================================================

export const GENDERS = ["Male", "Female", "Prefer not to say"];

// GitHub-style: 1–39 chars, letters/digits/single hyphens,
// no leading/trailing hyphen, no "--". Same regex as the backend.
const USERNAME_PATTERN = /^(?=.{1,39}$)(?!-)(?!.*--)(?!.*-$)[A-Za-z0-9-]+$/;

// Each rule is shown as a live checklist under the password box.
export const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
  { label: "A special character", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

// Today as "YYYY-MM-DD" (UTC, like the backend) — the latest allowed birth date.
export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Checks every field and returns an object of error messages keyed by field
 * name, e.g. { username: "Invalid username format." }.
 * An empty object means the form is valid.
 */
export function validateSignup(form) {
  const errors = {};

  if (!form.firstName.trim()) errors.firstName = "First name is required.";
  else if (form.firstName.trim().length > 100) errors.firstName = "Max 100 characters.";

  if (!form.lastName.trim()) errors.lastName = "Last name is required.";
  else if (form.lastName.trim().length > 100) errors.lastName = "Max 100 characters.";

  if (!form.dateOfBirth) errors.dateOfBirth = "Date of birth is required.";
  else if (form.dateOfBirth > todayIso()) errors.dateOfBirth = "Date of birth cannot be in the future.";

  if (!GENDERS.includes(form.gender)) errors.gender = "Please choose an option.";

  if (!form.email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.email = "Enter a valid email address.";

  if (!form.username) errors.username = "Username is required.";
  else if (!USERNAME_PATTERN.test(form.username))
    errors.username = "Use 1–39 letters, numbers or single hyphens (not at the start or end).";

  if (!PASSWORD_RULES.every((rule) => rule.test(form.password)))
    errors.password = "Password doesn't meet all the requirements below.";

  if (form.confirmPassword !== form.password) errors.confirmPassword = "Passwords don't match.";

  return errors;
}

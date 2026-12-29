// Live checklist of the password rules, shown under a password box
// (Sign up and Reset password). Re-evaluated on every keystroke: each
// keystroke updates the parent's state, and a state change re-renders.
import { PASSWORD_RULES } from "../../utils/signupValidation";
import "./PasswordChecklist.css";

export default function PasswordChecklist({ id, password }) {
  return (
    <div className="password-checklist" id={id}>
      <p className="password-checklist__title">Your password must contain:</p>
      <ul className="password-checklist__rules">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li key={rule.label} className={met ? "is-met" : ""}>
              {met ? "✓" : "•"} {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

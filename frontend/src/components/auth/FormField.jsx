// One labelled form field: label on top, the input (passed as children),
// then either an error message (red) or an optional hint (grey).
import "./FormField.css";

export default function FormField({ label, htmlFor, error, hint, children }) {
  return (
    <div className={`field ${error ? "field--error" : ""}`}>
      <label className="field__label" htmlFor={htmlFor}>{label}</label>
      {children}
      {error ? (
        <p className="field__error" role="alert">{error}</p>
      ) : (
        hint && <p className="field__hint">{hint}</p>
      )}
    </div>
  );
}

// A password box with a small eye button that shows / hides what was typed.
//
// Use it exactly like <input type="password" … /> — every prop you pass
// (id, name, value, onChange, autoComplete…) goes straight to the real <input>.
//
// How it works: "showing" a password just means switching the input's
// type from "password" (dots) to "text" (readable). One boolean in state.
import { useState } from "react";
import { FaEye, FaEyeSlash } from "react-icons/fa6";
import "./PasswordInput.css";

export default function PasswordInput(props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-input">
      {/* {...props} = "spread": copy every prop onto the <input>. */}
      <input {...props} type={visible ? "text" : "password"} />
      <button
        type="button" // NOT "submit" — clicking the eye must not submit the form
        className="password-input__toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        title={visible ? "Hide password" : "Show password"}
      >
        {visible ? <FaEyeSlash /> : <FaEye />}
      </button>
    </div>
  );
}

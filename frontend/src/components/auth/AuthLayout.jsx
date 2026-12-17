// Shared page shell for Login and Sign Up: a slim top bar (logo + back link)
// and a centered card. Each page passes its own title, subtitle, the form
// as `children`, and a `footer` (e.g. the "New here? Sign up" line).
import { useEffect } from "react";
import { Link } from "react-router";
import { profile } from "../../data/profile";
import ThemeToggle from "../common/ThemeToggle";
import "./AuthLayout.css";

export default function AuthLayout({ title, subtitle, footer, wide = false, children }) {
  // Switching pages keeps the old scroll position, so jump to the top on arrival.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    <div className="auth">
      <header className="auth__bar">
        <Link to="/" className="auth__logo">
          {initials}<span className="accent">.</span>
        </Link>
        <div className="auth__bar-right">
          <Link to="/" className="auth__back">← Back to portfolio</Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="auth__main">
        <div className={`auth__card ${wide ? "auth__card--wide" : ""}`}>
          <p className="auth__eyebrow">Portfolio Builder</p>
          <h1 className="auth__title">{title}</h1>
          {subtitle && <p className="auth__subtitle">{subtitle}</p>}

          {children}

          {footer && <div className="auth__footer">{footer}</div>}
        </div>
      </main>
    </div>
  );
}

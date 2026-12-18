// Slim top bar for the "Build your own" pages (/build, /build/edit).
// Logo on the left; on the right, whatever links/buttons the page passes
// as `children`, followed by the light/dark toggle.
import { Link } from "react-router";
import ThemeToggle from "./ThemeToggle";
import "./AppTopBar.css";

export default function AppTopBar({ children }) {
  return (
    <header className="app-top-bar">
      <Link to="/" className="app-top-bar__logo">
        JJ<span className="accent">.</span>
      </Link>
      <div className="app-top-bar__right">
        {children}
        <ThemeToggle />
      </div>
    </header>
  );
}

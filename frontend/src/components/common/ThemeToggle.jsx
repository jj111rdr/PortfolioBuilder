// Sun/moon button that switches between light and dark mode.
// Drop <ThemeToggle /> into any top bar — it needs no props.
import { useState } from "react";
import { FaMoon, FaSun } from "react-icons/fa6";
import { getTheme, setTheme } from "../../utils/theme";
import "./ThemeToggle.css";

export default function ThemeToggle({ className = "" }) {
  // Start from whatever theme the page already has (index.html set it).
  // Passing a FUNCTION to useState means it only runs on the first render.
  const [theme, setThemeState] = useState(getTheme);

  const nextTheme = theme === "dark" ? "light" : "dark";

  function handleClick() {
    setTheme(nextTheme);        // change the page (the <html> attribute)
    setThemeState(nextTheme);   // re-render this button with the other icon
  }

  // Show the icon of the mode you'll switch TO: a sun in dark mode, a moon in light.
  const Icon = theme === "dark" ? FaSun : FaMoon;

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`}
      onClick={handleClick}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
    >
      <Icon aria-hidden="true" />
    </button>
  );
}

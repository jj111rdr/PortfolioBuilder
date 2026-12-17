// ============================================================
//  THEME — light / dark mode.
//
//  How it works: the colors live as CSS variables in styles/theme.css.
//  Dark is the default; light overrides them when <html> has the
//  attribute data-theme="light". So switching themes is just changing
//  ONE attribute — the browser re-applies the variables everywhere.
//
//  The choice is saved in localStorage (survives closing the browser).
//  index.html applies the saved theme BEFORE React loads, so the page
//  never flashes the wrong colors. Keep THEME_KEY in sync with it.
// ============================================================

const THEME_KEY = "portfolio-builder-theme";

/** @returns {"light" | "dark"} the theme currently on the page */
export function getTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

/** Applies a theme to the page and remembers it for next visit. */
export function setTheme(theme) {
  // element.dataset.theme  <=>  the HTML attribute data-theme="..."
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked (e.g. some private modes) — the theme still
    // works for this visit, it just won't be remembered.
  }
}

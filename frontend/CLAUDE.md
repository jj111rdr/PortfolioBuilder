# Portfolio Builder — Frontend

> Read this when working inside `/frontend`. For the overall project (backend, DB, product
> vision), see the root `../CLAUDE.md`. This file covers the frontend only.

## What this is

The web frontend for **Portfolio Builder**. Two parts:
1. **Junaid's own portfolio** — a single-page showcase (DONE). This is what loads at the site root.
2. **"Build your own portfolio" flow** — register / login / CV upload / edit (NOT built yet).
   Will consume the backend ASP.NET Core auth APIs.

## Stack

- **React 19** + **Vite** (fast dev server, instant hot reload).
- **Plain CSS** — no Tailwind, no component library. One CSS file per component, plus global
  design tokens. Fonts (Inter + JetBrains Mono) loaded from Google Fonts in `index.css`.
- Node 24 / npm 11.

## Run / build

```bash
npm run dev      # dev server at http://localhost:5173 (Ctrl+C to stop cleanly)
npm run build    # production build to /dist
npm run preview  # preview the production build
```

> If `npm run dev` complains about a lock / "another Vite process", a previous server didn't shut
> down. Kill it (`taskkill //PID <pid> //F`) or stop all node, then re-run. Always stop with Ctrl+C.

## Architecture — SEPARATION OF CONCERNS (important)

This mirrors the backend's layering. **Keep it this way.**

```
src/
├── data/            ← CONTENT only. Plain JS objects/arrays. NO JSX, no styling.
│   ├── profile.js       name, tagline, about, email, social URLs
│   ├── experience.js    jobs
│   ├── projects.js      projects
│   ├── skills.js        skill groups
│   ├── education.js
│   └── achievements.js  certs, IELTS, IEEE, scholarships
├── components/      ← PRESENTATION. One component per section, each with its own .css.
│   ├── common/
│   │   ├── Section.jsx/.css      reusable section shell (numbered heading + spacing)
│   │   └── SocialLinks.jsx/.css  social icon row; hides any "TODO" placeholder link
│   ├── Navbar, Hero, About, Experience, Projects, Skills,
│   └── Education, Achievements, Contact, Footer   (each .jsx + .css)
│   └── auth/
│       ├── AuthLayout.jsx/.css   shell for login/signup (top bar + centered card; shared
│       │                         .auth-form / .auth-submit / .auth-alert styles live here)
│       └── FormField.jsx/.css    label + input/textarea + error/hint (also used by the editor)
│   ├── common/ThemeToggle, AppTopBar (logo + page links + toggle, for /build pages)
│   ├── portfolio/PortfolioView  renders a generated portfolio (dashboard preview + public page)
│   ├── portfolio/CvUploadForm   PDF picker + upload → onGenerated(portfolio)
│   └── editor/EditorSection, ItemListEditor (config-driven list editor: add/remove/reorder)
├── pages/           ← one component per ROUTE
│   ├── HomePage.jsx            "/"        — Junaid's portfolio (composes the sections)
│   ├── LoginPage.jsx           "/login"
│   ├── SignupPage.jsx          "/signup"
│   ├── BuildPortfolioPage.jsx  "/build"   — dashboard: loads existing portfolio; Edit / Re-upload
│   │                                        CV / share link / log out; upload form if none yet
│   ├── EditPortfolioPage.jsx   "/build/edit" — form over the portfolio JSON → PUT EditPortfolio
│   └── PublicPortfolioPage.jsx "/PortfolioBuilder/:username" — PUBLIC, STATIC, read-only share page
├── api/             ← the ONLY place that calls the backend (pages never fetch directly)
│   ├── apiClient.js     authFetch() (Bearer token + auto refresh on 401, shared in-flight
│   │                    refresh), ApiError, SessionExpiredError
│   ├── authApi.js       loginUser / registerUser / refreshTokens
│   └── portfolioApi.js  generatePortfolioFromCv / getPortfolio (null on 404) / updatePortfolio
├── utils/authStorage.js  session in sessionStorage {accessToken, refreshToken, username, userId}
├── utils/jwt.js          reads (not verifies) the JWT payload → userId for /refresh-token
├── utils/portfolioDraft.js toDraft()/fromDraft(): portfolio JSON ⇄ edit-form state
├── utils/signupValidation.js ← client-side mirror of backend sign-up rules (UX only)
├── styles/theme.css ← DESIGN TOKENS (colors, fonts, radii). Change the theme HERE, one place.
├── App.jsx          ← route table (<Routes>): URL → page
└── main.jsx         ← React entry point (wraps App in <BrowserRouter>)
```

Routing: **React Router v8** (`import … from "react-router"`). Use `<Link to>` / `useNavigate()`
for page changes; plain `<a href="#id">` only for in-page section anchors on the home page.
Icons: **react-icons** (`react-icons/fa6`, Font Awesome).

### Rules to follow when editing
- **Content changes go in `src/data/*.js`, never hardcoded in components.** A component reads its
  data and renders it. (Same reason the backend keeps SQL out of controllers.)
- **To restyle the whole site, edit `src/styles/theme.css`** (CSS variables). Don't scatter raw
  colors in component CSS — reference the `--tokens`.
- **Each section = its own component + its own `.css` file.** Don't merge sections into one file.
- Keep components small and readable — this codebase doubles as Junaid's React learning material.

## Current theme

**Light + dark mode.** `src/styles/theme.css` defines the dark tokens in `:root` and overrides
only the colors in `:root[data-theme="light"]`. `<ThemeToggle />` (`components/common/`) flips the
`data-theme` attribute on `<html>` via `utils/theme.js` (saved in localStorage). An inline script
in `index.html` applies the saved theme (or the OS preference) before first paint — no flash.
**Never hardcode colors in component CSS** — use a token, or light mode breaks.

Generated portfolios: the AI returns a `contact` object (email, phone, whatsapp, location,
linkedin, github, website, facebook, instagram, twitter). `utils/contactLinks.js` turns it into
**sanitized** hrefs (http/https only — CV data is untrusted) for `<SocialLinks links={...} />`.

Dark tokens:
`--bg #0b0f19`, `--surface #131b2e`, `--accent #64ffda` (teal), `--accent-2 #38bdf8` (sky),
text `--text #e6edf7` / `--text-muted #94a3b8`. Fonts: Inter (body), JetBrains Mono (accents/labels).

## Placeholders still needing real values

In `src/data/profile.js`, replace the `TODO_` entries:
- `socials.github`, `socials.facebook`, `socials.instagram` (LinkedIn pulled from CV — verify it)
- confirm `email`
- optional photo: add `src/assets/profile.jpg` and set `hasPhoto: true`

Any social URL left starting with `TODO` is auto-hidden, so nothing broken renders.

## What's NEXT (frontend)

1. Real social links + optional photo.
2. **Auth UI** — login + signup pages are BUILT (navbar "Build your own portfolio" → /login →
   "New here? Sign up" → /signup). Remaining: implement the fetch calls in `src/api/authApi.js`:
   - Backend base URL (dev): `https://localhost:7036` (Scalar docs at `/scalar/v1`).
   - `POST /api/Authentication/create-user`, `POST /api/Authentication/login`
     (returns `{ accessToken, refreshToken }`), `POST /api/Authentication/refresh-token`.
   - Protected calls send header `Authorization: Bearer <accessToken>`.
   - **Decide:** where to store the token (in-memory vs httpOnly cookie) — see root CLAUDE.md.
   - Will need **CORS** enabled on the backend for the Vite origin (`http://localhost:5173`).
3. The generated-portfolio view (route per `<username>`), edit/save, CV upload.

## Teaching note
Junaid is learning JS/React from near-zero. Explain new concepts (hooks, props, state, fetch,
async) when they come up; prefer clear, conventional code over clever shortcuts.

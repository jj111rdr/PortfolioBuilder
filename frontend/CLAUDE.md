# Portfolio Builder — Frontend

> Read this when working inside `/frontend`. For the overall project (backend, DB, product
> vision), see the root `../CLAUDE.md`. This file covers the frontend only.

## What this is

The web frontend for **Portfolio Builder**. Two parts:
1. **Junaid's own portfolio** — a single-page showcase (DONE). This is what loads at the site root.
2. **"Build your own portfolio" flow** — register / login / CV upload / edit (BUILT & working).
   Consumes the backend ASP.NET Core auth + portfolio APIs.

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

Smaller follow-ups:
- Real social links + optional photo in `src/data/profile.js` (replace `TODO_` entries).

### DONE already (don't rebuild)
Auth UI (login/signup), token storage + auto-refresh (`api/apiClient.js`, `utils/authStorage.js`),
CV upload, the `/build` dashboard, the edit page, the public `/PortfolioBuilder/:username` page,
and the **admin dashboard** (`pages/AdminPage.jsx`, `/admin`) are all built. CORS is configured on
the backend. Base URL (dev): `https://localhost:7036`.

## Admin dashboard ✅ BUILT (spec kept below for reference)

How it works: ONE login endpoint for everyone. `LoginPage` calls `isAdmin()` (`utils/authStorage.js`),
which reads the role claim from the CURRENT access token via `getRoleFromToken()` (`utils/jwt.js`) —
the role is never stored separately, so it can't drift from the token. admin → `/admin`, user →
`/build`. `/admin` redirects non-admins and treats an API 403 as "not admin". `/build` shows a
"Users list" link for the admin. `utils/dates.js` treats timezone-less backend timestamps as UTC.

**Who:** only **Junaid** is admin (`Role = "admin"`, set in the DB; there is no "register as admin").
Everyone else is `"user"`. The admin page is **read-only** — a table of all users.

**How the frontend knows someone is admin:** the role is a claim inside the JWT (not in the login
response body). Extend `utils/jwt.js` to read the **role claim** from the decoded payload — the key
is the long URI `http://schemas.microsoft.com/ws/2008/06/identity/claims/role`, value `"admin"`.
After login, if role is admin, send them to `/admin` (and/or show an "Admin" link); otherwise `/build`.

**The endpoint (already built on the backend):**
- `GET /api/AdminUser/get-users` — requires `Authorization: Bearer <token>` of an **admin**.
- Server enforces `[Authorize(Roles = "admin")]`: a normal user's token gets **403**. The frontend
  role-gate is only UX — the server is the real guard, so handle a 403 gracefully.
- Add a `getUsers()` call in a new `src/api/adminApi.js` (use `authFetch`, like the other api modules —
  pages never fetch directly).

**Response shape** (ASP.NET serializes C# PascalCase → **camelCase** JSON):
```json
{
  "totalUsers": 12,
  "users": [
    {
      "username": "mali1980",
      "firstName": "Muhammad", "lastName": "Ali",
      "dateOfBirth": "1980-05-01",          // date only
      "gender": "Male",
      "email": "muhammad.ali@example.com",
      "createdAt": "2026-12-08T20:20:31Z",  // full timestamp
      "portfolioLink": "https://.../mali1980", // NULLABLE — null if no portfolio yet
      "updatedAt": "2026-12-13T16:52:51Z"      // NULLABLE — null if no portfolio
    }
  ]
}
```

**The page (`pages/AdminPage.jsx`, route `/admin`):**
- Show the **total user count** prominently, then a **table**: Username · Name (first + last) · DOB ·
  Gender · **Email (clickable `mailto:`)** · Created At (formatted) · **Portfolio Link (clickable `<a>`,
  or "—" when null)** · Updated At (formatted, or "—" when null).
- Gate the route: render only for an admin; a non-admin (or a 403) → redirect to `/build` or `/login`.
- Reuse existing shells (`AppTopBar`, theme tokens) and the design system — no new colors.

**Constraints (important — do NOT add these):** no delete-user, no editing other users' portfolios,
no destructive controls at all. The admin edits his OWN portfolio in code (`src/data/*.js`), so the
/admin top bar has only "Junaid's portfolio" (→ `/`) and "Log out" — no edit link.
This is a free community site — the admin view is purely informational.

## Teaching note
Junaid is learning JS/React from near-zero. Explain new concepts (hooks, props, state, fetch,
async) when they come up; prefer clear, conventional code over clever shortcuts.

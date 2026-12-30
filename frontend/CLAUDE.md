# Portfolio Builder — Frontend

> Read this when working inside `/frontend`. For the overall project (backend, DB, product
> vision), see the root `../CLAUDE.md`. This file covers the frontend only.

## Current state

✅ **DONE (Dec 2026):** cookie-auth + CSRF migration, email-confirmation flow, forgot/reset password
pages, and `DeleteImage` cleanup. No frontend auth work is pending. The sections below are kept as
the reference for how it works.

**How auth is built now:**
- `src/auth/`: `AuthProvider` (in-memory `{ username, role }`, restored on start via `getMe()` → then
  `fetchCsrfToken()`), `useAuth()` hook, `RequireAuth` route guard (`adminOnly` prop) used in `App.jsx`.
  While the first `/me` is pending, RequireAuth shows "Loading…" (so a reload doesn't bounce to /login).
- `api/apiClient.js`: `authFetch` (no Bearer; CSRF header on mutations; 401 → shared `refreshOnce()`
  → retry; refresh fails → `setSessionExpiredHandler` callback clears the user → RequireAuth redirects to
  `/login` with `sessionExpired`; 403 "CSRF validation failed." → `fetchCsrfToken()` + retry once).
- `authApi.getMe()` does its OWN 401→refresh→retry (not authFetch), so a never-logged-in visitor
  doesn't trigger the "session expired" flow. A logged-out visit therefore shows two 401s in the
  network tab (/me, /refresh-token) — expected.
- Edit page image cleanup: on Save, deletes (previously saved ∪ uploaded-this-visit) − still used;
  on leaving without saving (unmount), deletes the unsaved uploads.

## What this is

The web frontend for **Portfolio Builder**. Two parts:
1. **Junaid's own portfolio** — a single-page showcase (DONE). This is what loads at the site root.
2. **"Build your own portfolio" flow** — register / login / CV upload / edit (BUILT, on cookie auth). Consumes the backend ASP.NET Core auth + portfolio APIs.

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
> The backend must be running too (`https://localhost:7036`) — Vite proxies to it.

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
│   │   ├── SocialLinks.jsx/.css  social icon row; hides any "TODO" placeholder link
│   │   └── ThemeToggle, AppTopBar (logo + page links + toggle, for /build pages)
│   ├── Navbar, Hero, About, Experience, Projects, Skills,
│   │   Education, Achievements, Contact, Footer   (each .jsx + .css)
│   ├── auth/
│   │   ├── AuthLayout.jsx/.css   shell for login/signup (top bar + centered card; shared
│   │   │                         .auth-form / .auth-submit / .auth-alert styles live here)
│   │   └── FormField.jsx/.css    label + input/textarea + error/hint (also used by the editor)
│   │   (also PasswordInput — password box with a show/hide eye; use it for EVERY password field —
│   │    PasswordChecklist, ResendConfirmationForm)
│   ├── portfolio/PortfolioView  renders a generated portfolio (dashboard preview + public page)
│   ├── portfolio/CvUploadForm   PDF picker + upload → onGenerated(portfolio)
│   └── editor/EditorSection, ItemListEditor (config-driven list editor: add/remove/reorder),
│       ImageUploadField (one optional image: preview + upload-on-select)
├── auth/            ← AuthProvider (who is logged in), useAuth(), RequireAuth (route guard)
├── pages/           ← one component per ROUTE
│   ├── HomePage.jsx            "/"        — Junaid's portfolio (composes the sections)
│   ├── LoginPage.jsx           "/login"
│   ├── SignupPage.jsx          "/signup"
│   ├── BuildPortfolioPage.jsx  "/build"   — dashboard: loads existing portfolio; Edit / Re-upload
│   │                                        CV / share link / log out; upload form if none yet
│   ├── EditPortfolioPage.jsx   "/build/edit" — form over the portfolio JSON → PUT EditPortfolio
│   ├── AdminPage.jsx           "/admin"   — read-only users table (admin only)
│   ├── PublicPortfolioPage.jsx "/PortfolioBuilder/:username" — PUBLIC, STATIC, read-only share page
│   ├── ConfirmEmailPage.jsx    "/confirm-email"   (POSTs the token once; resend form on failure)
│   ├── ForgotPasswordPage.jsx  "/forgot-password"
│   └── ResetPasswordPage.jsx   "/reset-password"
├── api/             ← the ONLY place that calls the backend (pages never fetch directly)
│   ├── apiClient.js     authFetch (cookies + CSRF + refresh), fetchCsrfToken, refreshOnce
│   ├── authApi.js       login / getMe / logout / register / confirm / resend / forgot / reset
│   ├── adminApi.js      getUsers()
│   └── portfolioApi.js  generatePortfolioFromCv / getPortfolio (null on 404) / updatePortfolio /
│                        uploadImage / deleteImage
├── utils/portfolioDraft.js toDraft()/fromDraft(): portfolio JSON ⇄ edit-form state
├── utils/imageUrl.js     toImageSrc(): validated stored image path → URL for <img>
├── utils/dates.js        treats timezone-less backend timestamps as UTC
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
- **Backend error bodies are plain text** (not JSON) for 400/401/403 — show them as-is.

---

## Auth model (cookie-based) ✅ BUILT (original spec, kept for reference)

### Why (the short version)
Tokens in `sessionStorage` are readable by any JavaScript on the page, so a single XSS bug (a bad
npm package, unsafe HTML rendering) could steal them. The backend now puts both tokens in
**`HttpOnly; Secure; SameSite=Strict` cookies**: the browser stores and sends them automatically, and
**JS can never read them**. Because cookies auto-send, the backend also requires a **CSRF token** on
state-changing requests.

### 1. Go same-origin (REQUIRED — nothing works cross-origin any more)
The backend **removed CORS** and the cookies are `SameSite=Strict`, so the browser must only ever talk
to `http://localhost:5173`. Vite forwards backend paths.

- `vite.config.js` already proxies `/api`. **Add `/ImageUploads`** (uploaded images are served by the
  backend) with the same options:
  ```js
  proxy: {
    '/api':          { target: 'https://localhost:7036', changeOrigin: true, secure: false },
    '/ImageUploads': { target: 'https://localhost:7036', changeOrigin: true, secure: false },
  }
  ```
- `.env.development` currently has `VITE_API_BASE_URL=https://localhost:7036` → **set it to empty**
  (`VITE_API_BASE_URL=`) so every call is relative (`/api/...`). Keep the variable so production can
  set a base later. Both `apiClient.js` and `authApi.js` read it.
- `utils/imageUrl.js` `toImageSrc()`: with `API_BASE` empty it returns the same-origin path
  (`/ImageUploads/<user>/<file>`), which the proxy serves. **Keep its path-shape validation** (the JSON
  is user-controlled). Update its comments — images are no longer cross-origin.

### 2. Delete client-side token handling
- **Delete `utils/jwt.js`** and all JWT decoding. **Remove** `accessToken` / `refreshToken` / `userId`
  from storage and the `Authorization: Bearer` header from `authFetch`.
- Replace `utils/authStorage.js` with a small **in-memory session** holding only non-sensitive
  `{ username, role }` (a React context like `AuthProvider` + `useAuth()` is the conventional choice).
  It's fine for it to be lost on reload — `/me` restores it (next step).

### 3. Identity comes from `GET /api/Authentication/me`
- Returns `{ username, role }` → logged in. **401** → not logged in.
- Call it **on app start** to restore the session (the cookie survives reloads), and **after login**.
- **Admin check:** `role === "admin"` from `/me` (replaces `getRoleFromToken()`). The server still
  enforces `[Authorize(Roles = "admin")]`; the frontend check is only for routing/UX.

### 4. Login / logout / refresh
- **Login** `POST /api/Authentication/login` `{ username, password }`:
  - **200** → body `{ username }`; cookies are set. Then call `/me` (role) and `/csrf` (step 5), then
    route: admin → `/admin`, user → `/build`.
  - **401** → "Invalid username or password."
  - **403** → email not confirmed (see Email confirmation). Show the message + a **Resend
    confirmation email** action.
- **Logout** `POST /api/Authentication/logout` (no body, **no CSRF header needed** — it's exempt), then
  clear the in-memory session and go to `/`.
- **Refresh** `POST /api/Authentication/refresh-token` — **no body** (the cookie carries the token).
  200 = new cookies set; 401 = session over.

### 5. CSRF token
- After login (and on app start once `/me` succeeds): `GET /api/Authentication/csrf`. It sets a
  readable `XSRF-TOKEN` cookie. **The token is bound to the logged-in user**, so always fetch it
  **after** login (fetching it while logged out and reusing it after login fails).
- On every **POST / PUT / DELETE / PATCH**, read the cookie and send header `X-XSRF-TOKEN`:
  ```js
  function csrfHeader() {
    const raw = document.cookie.split('; ').find(c => c.startsWith('XSRF-TOKEN='))?.split('=')[1];
    return raw ? { 'X-XSRF-TOKEN': decodeURIComponent(raw) } : {};
  }
  ```
- Exempt routes (no header needed, but sending it is harmless): login, create-user, refresh-token,
  forgot/reset-password, confirm-email, resend-confirmation, logout.
- If a mutation returns **403 with body `CSRF validation failed.`**, call `/csrf` once and retry it once.

### 6. `authFetch` (apiClient.js) — the new shape
- Relative URL, **no Authorization header**; merge `csrfHeader()` for mutating methods. Same-origin
  fetch sends cookies by default (no `credentials: "include"` needed through the proxy).
- On **401**: call `refresh-token` once (keep the existing **shared in-flight refresh** so parallel
  401s trigger only one refresh), then retry the original request once. If refresh fails → clear the
  in-memory session and redirect to `/login` (`SessionExpiredError`, as today).
- FormData uploads: still **don't set `Content-Type`**; do add the CSRF header.

### ⚠️ Casing matters
The `refresh_token` cookie is scoped to `Path=/api/Authentication` and **cookie paths are
case-sensitive**. Always call auth endpoints as `/api/Authentication/...` (capital **A**), or the
refresh cookie won't be attached and refresh silently fails.

### Auth endpoint reference
| Method | Path (`/api/Authentication/...`) | Body | Notes |
|---|---|---|---|
| POST | `create-user` | signup fields | 200 = "check your email"; does **not** log in |
| POST | `login` | `{ username, password }` | sets cookies; 401 bad creds; 403 unconfirmed |
| GET | `me` | — | `{ username, role }` or 401 |
| GET | `csrf` | — | sets `XSRF-TOKEN` cookie |
| POST | `refresh-token` | — | rotates cookies |
| POST | `logout` | — | clears cookies + revokes |
| POST | `confirm-email` | `{ token }` | 200 / 400 invalid-expired |
| POST | `resend-confirmation` | `{ email }` | always generic 200 |
| POST | `forgot-password` | `{ email }` | always generic 200 |
| POST | `reset-password` | `{ token, newPassword }` | 200 / 400 with message |

---

## Email confirmation ✅ BUILT

New accounts must confirm their email before they can log in.

- **Signup success:** do **not** auto-login. Show the backend's message ("Account created… check your
  email and confirm your address before logging in") with a link to `/login`.
- **Login 403:** show "Please confirm your email…" plus a **Resend confirmation email** button that
  asks for the email (or reuses one the user typed) → `POST resend-confirmation { email }` → always show
  the same generic message ("If an unconfirmed account with that email exists, a new link was sent").
- **`/confirm-email` page** (the emailed link points to `http://localhost:5173/confirm-email?token=...`):
  - Read the token: `const [params] = useSearchParams(); const token = params.get('token');`
  - No token → "Invalid confirmation link" + the resend form.
  - Otherwise `POST confirm-email { token }` **once** on mount (guard against React StrictMode's double
    effect in dev — a second call fails because the token is single-use).
  - **200** → "Your email is confirmed" + link to `/login`. **400** → the error + the resend form.

## Password reset ✅ BUILT

Two public (no-auth) pages + a "Forgot password?" link on the Login page.

**1. `/forgot-password`** — one email input → `POST forgot-password { email }`. **Always show the same
success message** ("If an account with that email exists, we've sent a password reset link. Check your
inbox and spam.") — the backend returns the same 200 either way (anti-enumeration).

**2. `/reset-password`** (the emailed link is `http://localhost:5173/reset-password?token=<token>`):
- Read `token` from the query string (`useSearchParams`). No token → "Invalid reset link".
- New password + confirm → `POST reset-password { token, newPassword }`.
- **200** → success + go to `/login`. **400** → show the plain-text error (invalid/expired token, or a
  weak/common password — same rules as signup: 8+ chars, upper/lower/digit/special).
- A reset revokes the user's sessions server-side, so they simply log in fresh.

---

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

---

## Admin dashboard ✅ BUILT (on cookie auth)

ONE login endpoint for everyone; after login, admin → `/admin`, user → `/build`. **Change:** the
admin check must come from `/me`'s `role` (not the JWT — `utils/jwt.js` is being deleted). `/admin`
still redirects non-admins and treats an API 403 as "not admin". `/build` shows a "Users list" link for
the admin.

- Endpoint: `GET /api/AdminUser/get-users` via `adminApi.getUsers()` (uses `authFetch`; the cookie now
  authenticates it — no Bearer header). Server enforces `[Authorize(Roles = "admin")]`.
- Response (camelCase): `{ totalUsers, users: [{ username, firstName, lastName, dateOfBirth, gender,
  email, createdAt, portfolioLink (nullable), updatedAt (nullable) }] }`.
- Table: Username · Name · DOB · Gender · Email (`mailto:`) · Created At · Portfolio Link (or "—") ·
  Updated At (or "—").
- **Constraints — do NOT add:** delete-user, editing other users' portfolios, any destructive control.
  The admin edits his own portfolio in code (`src/data/*.js`). Read-only, informational.

## Image uploads ✅ BUILT (same-origin)

`components/editor/ImageUploadField` (preview + Upload/Replace/Remove, uploads on select). 1 profile
photo (`content.photo`), 1 image per experience (`experience[i].image`), 1 per project
(`projects[i].image`) — all optional, single strings. Hints: photo **600 × 600**, experience/project
**1200 × 675 (16:9)**.

- `POST /api/Portfolio/UploadImage` — multipart, field **`file`**, jpg/jpeg/png/webp, max 3 MB. Returns a
  root-relative URL string `"/ImageUploads/<username>/<guid>.<ext>"`. **Don't set `Content-Type`** for
  FormData; **do** send the CSRF header (it's a POST).
- Upload-on-select → URL into the draft → **Save** (`PUT EditPortfolio`) persists it in the JSON.
- **Rendering:** always go through `toImageSrc()` (validates the path shape). With the proxy, images
  are same-origin — no `https://localhost:7036` prefix needed.
- **Optional cleanup:** `DELETE /api/Portfolio/DeleteImage?imageUrl=<stored url>` (idempotent, only the
  caller's own files, needs the CSRF header). Call it on Remove/Replace **after** the new state is
  saved, so a failure never leaves the user without an image.
- Re-uploading a CV regenerates the portfolio: `content.photo` is **preserved**, per-item images are
  cleared — warn before re-upload. **The backend deletes those cleared image files itself** (inside
  `GenerateFromCv`), so the frontend must NOT call `DeleteImage` for them.

## Teaching note
Junaid is learning JS/React from near-zero. Explain new concepts (hooks, props, state, fetch,
async, context, cookies vs storage) when they come up; prefer clear, conventional code over clever
shortcuts.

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
│   └── editor/EditorSection, ItemListEditor (config-driven list editor: add/remove/reorder),
│       ImageUploadField (one optional image: preview + upload-on-select)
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
│   └── portfolioApi.js  generatePortfolioFromCv / getPortfolio (null on 404) / updatePortfolio /
│                        uploadImage
├── utils/authStorage.js  session in sessionStorage {accessToken, refreshToken, username, userId}
├── utils/jwt.js          reads (not verifies) the JWT payload → userId for /refresh-token
├── utils/portfolioDraft.js toDraft()/fromDraft(): portfolio JSON ⇄ edit-form state
├── utils/imageUrl.js     toImageSrc(): validated stored image path → backend URL for <img>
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

## Image uploads ✅ BUILT (spec kept below for reference)

How it's built: `components/editor/ImageUploadField` (preview + Upload/Replace/Remove, uploads on
select, calls the LATEST onChange when the upload finishes). `ItemListEditor` has an `"image"` field
type; while any upload runs, the edit page disables Save and the list's reorder/remove/add.
`utils/imageUrl.js` `toImageSrc(path)` prepends `API_BASE` and ACCEPTS ONLY the upload endpoint's
path shape (`/Folder/user/file.jpg|png|webp`) — the JSON is user-controlled, so never render a raw
`photo`/`image` value. Hints: profile photo **600 × 600 px**; experience/project **1200 × 675 px
(16:9)** — cards crop to 16:9. Photo renders left of the name (same sizes as `.hero__photo`),
project screenshot at the top of its card above the name, job image under the dates.
Removing/replacing an image currently only changes the path in the JSON; the old file stays on disk.
**A delete endpoint now exists** — `DELETE /api/Portfolio/DeleteImage?imageUrl=<stored url>` (`[Authorize]`,
idempotent, confined to the caller's own folder). Optional enhancement: on Remove/Replace, also call it
(via an `deleteImage(url)` in `portfolioApi.js`) to clean up the orphaned file. Not required — the image
disappears from the portfolio either way — but it frees server storage.

Users can optionally add **1 profile photo**, **1 image per experience**, and **1 image per project**
(exactly one each — a single string field, not an array). Images are OPTIONAL.

**Endpoint (backend, done):**
- `POST /api/Portfolio/UploadImage` — `[Authorize]`, **multipart/form-data**, field name **`file`**.
- Accepts **jpg / jpeg / png / webp**, **max 3 MB**. Rejects others with `400` (plain-text message).
- Returns a **root-relative URL string** like `"/ImageUploads/<guid>.webp"` (JSON string in the body).
- Add an `uploadImage(file)` call in `src/api/portfolioApi.js` using `authFetch` with a `FormData` body.
  **Do NOT set a `Content-Type` header for FormData** — the browser sets the multipart boundary itself.

**⚠️ Cross-origin images — READ THIS.** Images are served by the **backend** (`https://localhost:7036`),
not the Vite frontend (`http://localhost:5173`). The stored URL is **root-relative on purpose**, so when
you render it you must **prepend the backend base URL**: `<img src={API_BASE + photo} />`. (Use the same
base URL constant the api modules already use. `<img>` loads cross-origin fine — no CORS needed.)

**Where the URL goes in the portfolio JSON** (added client-side, then saved via `PUT EditPortfolio`):
- Profile photo → **top-level** `content.photo` (string).
- Each experience item → `experience[i].image` (string).
- Each project item → `projects[i].image` (string).

**Flow — upload-on-select (two sequential calls, NOT parallel):**
1. User picks an image in the editor → immediately `POST /UploadImage` → get the URL back.
2. Put that URL into the edit-form state (`content.photo` / the item's `image`) + show a preview
   (remember to prepend `API_BASE`).
3. User clicks **Save** → the existing `PUT /EditPortfolio` persists the whole `Content` (text + URLs).
   No new save endpoint — the image URL rides along in the portfolio JSON.

**Rendering (public + dashboard views, `PortfolioView.jsx`):** if `content.photo` exists, show it
(prepend `API_BASE`); likewise each experience/project `image`. All optional — render nothing if absent.

**Re-uploading a CV regenerates/overwrites the portfolio.** The backend now **preserves `content.photo`**
across regeneration, but **per-item images** (`experience[i].image`, `projects[i].image`) still reset
(those items change). Warn the user before re-upload (e.g. "Re-uploading your CV will rebuild your
portfolio; your profile photo is kept but project/experience images will be cleared").

**Constraint:** images are optional and purely cosmetic — don't block save or CV-generation on them.

## Password reset (TO BUILD) 🔜

Two public (no-auth) pages + a link on the Login page.

**1. "Forgot password?" — link on the Login page → `/forgot-password` page.**
- A single email input + submit.
- `POST /api/Authentication/forgot-password` with `{ email }` (no auth header).
- **Always show the same success message** regardless of the response: e.g. *"If an account with that
  email exists, we've sent a password reset link. Check your inbox (and spam)."* The backend
  deliberately returns the same generic 200 either way (anti-enumeration) — don't reveal whether the
  email was found.

**2. Reset page → `/reset-password` (the emailed link points here).**
- **Read the `token` from the URL query string** — this is the key detail. The emailed link is
  `http://localhost:5173/reset-password?token=<token>`. Grab it with
  `const [params] = useSearchParams(); const token = params.get('token');` (React Router).
- Show a new-password field (+ confirm). On submit:
  `POST /api/Authentication/reset-password` with `{ token, newPassword }` (no auth header).
- **On 200:** show success + send the user to `/login`.
- **On 400:** show the returned plain-text error (invalid/expired token, or password too weak/common —
  same strength rules as signup: 8+ chars, upper/lower/digit/special).
- If there's no `token` in the URL, show an error ("invalid reset link") instead of the form.
- After a successful reset the user's old sessions are revoked server-side — they just log in fresh.

**API module:** add `forgotPassword(email)` and `resetPassword(token, newPassword)` to
`src/api/*` — both are plain `fetch` (no token needed), POST JSON.

## Teaching note
Junaid is learning JS/React from near-zero. Explain new concepts (hooks, props, state, fetch,
async) when they come up; prefer clear, conventional code over clever shortcuts.

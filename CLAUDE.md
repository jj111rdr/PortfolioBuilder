# Portfolio Builder — Project Context

> This file is the single source of truth for what this project is and how it's built.
> Claude Code reads it automatically each session. Keep it updated as the project grows.

## The Big Idea

**Portfolio Builder** is a web app by **Junaid Javed** that does two things.
**Working name: "JJ website"** — use this name when talking about the site as a whole (its users,
"not a JJ website user", etc.).

1. **Showcases Junaid's own portfolio** at the site root (`junaidjavedjj.com`) — who he is,
   where he's from, job experience, university & personal projects, and links to LinkedIn,
   Facebook, Instagram, and email.
2. **Lets any visitor "Build your own portfolio."** A visitor registers, logs in, uploads
   their CV, and an **LLM/AI API** parses the CV and generates a portfolio for them, published at
   `https://junaidjavedjj.com/PortfolioBuilder/<username>`. They can then **edit** it, upload a
   **profile picture** (optional), and **save**. They can log back in later to edit, re-upload a
   new CV, or change the photo.

### Roles
- Every registered user has role **`user`** (lowercase).
- **Only Junaid** has role **`admin`** (assigned directly in the DB — there is deliberately no
  "register as admin" endpoint).
- When the **admin logs in**, he sees a table of all users: **Username, Full Name, Portfolio Link**,
  and can edit his own portfolio (which updates `junaidjavedjj.com`).

## About the developer (context for how to help)

- Junaid is a **WinForms desktop dev transitioning to web development**. This is his first
  web project — the stepping stone.
- **Comfortable with:** C#, ASP.NET Core Web APIs, EF Core, SQL Server.
- **Revising:** HTML & CSS (learned years ago at university).
- **Learning next:** JavaScript, then a framework like **React**.
- **How to help:** explain concepts clearly and patiently, teach the *why* not just the *what*,
  push him to keep momentum, and flag bugs/security issues proactively. He wants to genuinely
  understand, not just receive finished code.

---

## Current State — Backend (ASP.NET Core Web API)

The backend is **.NET 10**, built **database-first** (SQL scripts define the schema, then the EF
model is scaffolded from the DB — NOT code-first migrations).

### What's DONE ✅
- **Authentication module**, fully working:
  - `POST /api/Authentication/create-user` — register (with validation, see below)
  - `POST /api/Authentication/login` — returns `{ accessToken, refreshToken }`
  - `POST /api/Authentication/refresh-token` — rotates tokens
  - `GET  /api/Authentication/Authenticated` — `[Authorize]` test endpoint
  - `GET  /api/Authentication/Admin` — `[Authorize(Roles = "admin")]` test endpoint
- **JWT** access tokens (15 min) + **refresh tokens** (1 day, stored in DB, rotated on use).
  Signing: HMAC-SHA256, key/issuer/audience in `appsettings.json` under `AppSettings`.
- **Password hashing:** `PasswordHasher<User>` (ASP.NET Identity, PBKDF2).
- **Registration validation:** unique username & email (case-insensitive), GitHub-style username
  format, password strength (8+ chars, upper/lower/digit/special), future-DOB rejection, and a
  **Have-I-Been-Pwned** k-anonymity check for compromised passwords (fails open if HIBP is down).
- **Password reset (email-based)**, fully working:
  - `POST /api/Authentication/forgot-password` `{ email }` — `[AllowAnonymous]`. Always returns the
    same generic 200 (**anti-enumeration** — never reveals whether the email exists). If it does,
    emails a reset link.
  - `POST /api/Authentication/reset-password` `{ token, newPassword }` — `[AllowAnonymous]`. Validates
    the token + expiry, reuses the strength + HIBP checks, sets the new password, **burns the token**
    (single-use), and **revokes refresh tokens**.
  - **Token:** 256-bit random, emailed in plaintext inside the link; only its **SHA-256 hash** +
    expiry are stored on `Users` (`PasswordResetTokenHash`, `PasswordResetTokenExpiry`). 15-min
    lifetime (`PasswordReset:TokenLifetimeMinutes`). SHA-256 (fast) is correct here because the token
    is high-entropy — unlike passwords, which use slow PBKDF2.
  - **Email:** `IEmailSender`/`EmailSender` via **MailKit** over Gmail SMTP (STARTTLS:587). Non-secret
    `Email:*` (host/port/from) in `appsettings.json`; `Email:SmtpUser`/`SmtpPassword` (Gmail **App
    Password**) in `appsettings.Development.json` (gitignored). Provider-swappable by design.

- **Portfolio APIs**, fully working (`PortfolioController` → `PortfolioService`):
  - `POST /api/Portfolio/CreatePortfolio` — `[Authorize]`, creates the user's portfolio row
    (derives `FullName`, builds `PortfolioLink`). One-per-user. username from JWT, not body.
  - `GET  /api/Portfolio/{username}` — `[AllowAnonymous]`, public fetch. Returns
    `PortfolioResponseDto` with `Content` as **real nested JSON** (not an escaped string).
  - `PUT  /api/Portfolio/EditPortfolio` — `[Authorize]`, edits `Headline` + `Content`.
    **IDOR-proof** (username from JWT).
  - `POST /api/Portfolio/GenerateFromCv` — `[Authorize]`, the CV→AI feature (see below).
  - `POST   /api/Portfolio/UploadImage` — `[Authorize]`, multipart `file`. Validates type
    (jpg/jpeg/png/webp by extension **and** content-type) + 3 MB cap, GUID filename, stores under
    `wwwroot/ImageUploads/<username>/`, returns the public URL (root-relative, e.g.
    `/ImageUploads/<username>/<guid>.jpg`). username from JWT.
  - `DELETE /api/Portfolio/DeleteImage?imageUrl=` — `[Authorize]`. Deletes one of the caller's OWN
    images: folder derived from the **JWT username** (not the request) and only `Path.GetFileName` of
    the input is used (kills IDOR + path traversal). Idempotent (missing file → still 204).
  - `IHandleImagesService`/`HandleImageService` is pure file storage (no DB, no Portfolio ID). Image
    URLs are stored inside the portfolio `Content` JSON via `EditPortfolio` (`photo`,
    `experience[i].image`, `projects[i].image`). Re-running CV generation **preserves `photo`**.
- **CV → AI generation pipeline**, fully working:
  - Pipeline: upload PDF → **PdfPig** extracts text → **Groq** LLM → **validate + normalize**
    JSON → save to `Portfolios.Content` (+ `Headline` lifted into its own column).
  - `ICvParsingService`/`CvParsingService` call Groq via the **OpenAI .NET SDK** (`json_object`
    mode, temp 0.2, max 8000 tokens). `IPdfTextExtractor`/`PdfTextExtractor` use PdfPig.
  - **Normalize, don't reject:** missing/null fields are backfilled with `""`/`[]` so any CV
    format succeeds. (See the detailed status in [`BACKEND_STATUS.md`](BACKEND_STATUS.md).)
  - **Experience bullets:** each job's points are an **array** (`"highlights": ["", ""]`), NOT a
    single string — so the frontend renders them as separate bullet lines. Anti-merge prompt rules
    enforce one array element per job (prevents the model stuffing two jobs into one object).
  - **Model:** uses **`gpt-oss-120b`** (bumped from 20b — better at nested-array structure).
- **CORS**, configured for the frontend: a `"DevCors"` policy in `Program.cs` allows the Vite dev
  server (`http://localhost:5173`) to call the API. `app.UseCors()` runs before auth. Add production
  origins here later.
- **Admin users API**, working (`AdminUserController` → `IAdminUserService`/`AdminUserService`):
  `GET /api/AdminUser/get-users` — `[Authorize(Roles = "admin")]`. Projects users (role `user`) to
  `UsersListDto` ({ TotalUsers, Users[] }) with `UserDetailsDto` — **DTOs only**, never the raw `User`
  entity. `PortfolioLink` via a `!= null ? ... : null` ternary (expression trees forbid `?.`).

### What's NEXT (backend) 🔜 — CURRENT FOCUS: Frontend (build-your-own flow)
The backend is essentially feature-complete for v1. Remaining work:
1. **Frontend** (React 19 + Vite, `/frontend`) — register → login → upload CV → view/edit the
   generated portfolio → save, plus the image-upload UI and the forgot/reset-password pages, wired to
   the auth + portfolio APIs. **Claude builds the frontend** (see `frontend/CLAUDE.md`).
2. **Hardening (later, pre-production):** move JWT tokens to httpOnly cookies (see frontend notes),
   rate-limit `forgot-password`, swap `Console.WriteLine` logging for `ILogger`, move storage to
   Cloudflare R2, and move remaining secrets to env vars.

**DONE this round:** admin users API, image upload + delete (per-user folders), email-based
password reset.

### AI/LLM decision (researched Dec 2026)
- **Provider: Groq** (free tier, no card) running **`gpt-oss-120b`** (currently; `gpt-oss-20b` also
  available) — an **open-weight, Apache-2.0**
  model. Chosen because: open-source model (hard requirement), free, extremely fast, and exposes an
  **OpenAI-compatible endpoint** (`https://api.groq.com/openai/v1`) so C# calls it with the official
  **OpenAI .NET SDK** — just point BaseUrl at Groq + use the Groq key.
- **Why not local:** Junaid's laptop (Quadro P1000, 4 GB VRAM) can't run a capable model locally.
- **Why not Gemini:** proprietary; the requirement is an open-source model.
- **Provider-swappable by design:** call it behind the OpenAI SDK / `Microsoft.Extensions.AI`
  `IChatClient`, so switching to OpenRouter / Mistral free tier later = config change, not a rewrite.
- **Structured output:** do NOT rely on Groq strict `json_schema` mode (flaky on gpt-oss). Instead:
  ask for `json_object` + put the schema in the prompt + **normalize, don't reject** — backfill any
  missing/null field with `""`/`[]` so every CV format succeeds. Valid JSON ≠ correct data.
- **Secrets:** `Groq:ApiKey` lives in **`appsettings.Development.json` (gitignored)**, NOT user-secrets
  (user-secrets silently failed to load on this machine — **don't revert**). Never put it in
  `appsettings.json` (committed). Non-secret `Groq:BaseUrl`/`Model` are in `appsettings.json`.
- **Privacy:** CV goes to a third-party API; acceptable for this product. Disclose it in the UI
  ("your CV is processed by a third-party AI to generate your portfolio").
- **Pipeline:** upload PDF → extract text (PdfPig) → send text + schema to Groq → validate+normalize
  JSON → save to `Portfolios.Content`.
- **PDF text extraction:** uses **PdfPig** (package id `PdfPig`, MIT, pure-managed, no native deps).
  `IPdfTextExtractor` / `PdfTextExtractor` in `Services/`. (Note: `UglyToad.PdfPig` is a *different*,
  squatted package — use `PdfPig`.)

### Product decision — image uploads (for the "Build your own" platform)
- The **platform lets each user optionally add images** to their portfolio — a profile picture
  AND **per-project screenshots** — because many users are independent devs who own their work.
- **Junaid's OWN portfolio stays text-only** (his employer's work is company/client property;
  describe it in words, never screenshot proprietary products). This is a constraint on the owner,
  NOT on platform users.
- Uploads (CV, profile photo, project images) share ONE upload mechanism, built once: an
  `[Authorize]` file endpoint → validate **type** (jpg/png/webp) + **size cap** + never trust the
  uploaded filename → store (local `wwwroot` first, **Azure Blob** later) → save a DB reference.
  Image uploads are an attack surface — validate strictly.

---

## Database

- **Server:** `localhost` (default instance), DB name **`Portfolio_Builder`**.
  Connection string in `appsettings.json` → `Server=localhost;Initial Catalog=Portfolio_Builder;...`.
- **Schema scripts** live in `/Database` (run in order): `01_Create_Users.sql`,
  `02_Create_Portfolios.sql`, `03_Promote_Admin.sql`, `04_Alter_Portfolios_AddContent.sql`
  (adds `Headline`, `Content` NVARCHAR(MAX) + `ISJSON` check, `UpdatedAt`).
- **Workflow:** edit SQL → run in SSMS → re-scaffold EF model with `Scaffold-DbContext`.

### `Users` table (the ACCOUNT)
`Id` (uniqueidentifier/GUID PK), `FirstName`, `LastName`, `DateOfBirth` (date),
`Gender` (Male/Female/Prefer not to say), `Email` (unique), `Username` (unique, GitHub rules),
`PasswordHash`, `Role` (`user`/`admin`), `RefreshToken`, `RefreshTokenExpireTime`, `CreatedAt`.

### `Portfolios` table (the PUBLIC CONTENT) — 1 user → 0..1 portfolio
`Id` (GUID PK), `Username` (FK → Users.Username, unique), `FullName`, `PortfolioLink` (unique),
`CreatedAt`, `Headline` (the AI-generated title, editable), `Content` (NVARCHAR(MAX), the portfolio
JSON — ISJSON-checked), `UpdatedAt`. Deleting a user cascades to their portfolio.

---

## Code Conventions (match these)

- **Layered:** `Controller` (thin — HTTP only) → `Service` (interface + impl, business logic + DB)
  → `AppDbContext` (EF) → SQL Server.
- **Folder layout:** `Controllers/`, `Services/` (with `I<Name>Service` interfaces),
  `Entities/{Data,Models,DTOs}/`.
- **File-scoped namespaces** (`namespace X;`), primary constructors for DI
  (`public class Foo(AppDbContext context) : IFoo`).
- **DTOs cross the API boundary; entities stay internal.** Never return `User` directly.
- **Roles are lowercase** everywhere (`user`, `admin`) — must match the DB CHECK constraint.
- Secrets: the **Groq API key lives in `appsettings.Development.json` (gitignored)** — NOT
  user-secrets (it silently failed to load here; don't revert). JWT key + connection string are
  still in `appsettings.json` for now (fine for learning; move to env vars for production).

---

## Frontend (IN PROGRESS)

Lives in **`/frontend`** (same repo). Stack: **React 19 + Vite** (plain CSS, no UI library).
Theme: **dark modern** (deep navy + teal accent). **See `frontend/CLAUDE.md` for full detail.**

**Working arrangement (decided):** to ship faster given Junaid's limited time, **Claude builds the
frontend** while Junaid focuses on the backend and gives design/content direction. React is a
*later* learning project for him (porting/understanding the working code), not a blocker now.

### Status
1. ✅ **Junaid's own portfolio page** — effectively complete (minor text tweaks pending). Single-page
   site (Hero, About, Experience, Projects, Skills, Education, Certifications, Contact, Footer).
   Content sourced from his CV. Text-only by design (see image-uploads decision above).
2. 🚧 **"Build your own portfolio" flow** — IN PROGRESS and working:
   - ✅ **Login / Signup pages** added, wired to the auth APIs.
   - ✅ **CV upload page** → calls `POST /api/Portfolio/GenerateFromCv`.
   - ✅ **`PortfolioView.jsx`** renders the generated portfolio (experience/projects/skills/
     education/achievements). Already handles `highlights` as an array (→ separate bullet `<li>`s).
   - ✅ **Logged-in dashboard (`/build`)** loads the user's EXISTING portfolio on login (no
     re-upload needed), with **Edit**, **Re-upload CV**, **View public page**, **Copy share link**,
     and **Log out**. Shows the upload form only if the user has no portfolio yet.
   - ✅ **Edit page (`/build/edit`)** — form over the portfolio JSON → `PUT /api/Portfolio/EditPortfolio`.
   - ✅ **Token refresh** — `authFetch()` (`frontend/src/api/apiClient.js`) retries a 401 once after
     calling `/refresh-token`; if that fails it clears the session and sends the user to `/login`.
3. ✅ Frontend talks to the backend (auth + CV generate working end-to-end; CORS configured).

### Decisions (made)
- **Public share page is STATIC (read-only).** `/PortfolioBuilder/<username>` is what a user shares
  with people who are NOT JJ website users: no login, no edit controls, no dashboard chrome — just
  the portfolio. All editing happens only behind login on `/build`.
- **Token storage — NOW:** `sessionStorage` (access + refresh token + username + userId). Fine for
  development. **PLANNED (decided, not yet built): move tokens to httpOnly cookies** so JavaScript
  (and therefore an XSS bug) can never read them. That needs backend work: login/refresh set
  `Set-Cookie` (HttpOnly, Secure, SameSite), refresh reads the cookie instead of the body, CORS gets
  `AllowCredentials()` with an explicit origin, frontend fetches use `credentials: "include"`, plus a
  logout endpoint that clears the cookie and revokes the refresh token in the DB.

### Still-open decisions
- None blocking right now.

### Teaching preferences
- Junaid is revising HTML/CSS and learning JS/React from near-zero — explain new JS/DOM/React
  concepts, don't assume prior JS knowledge. Keep code readable so he can learn by reading it.

---

## Housekeeping
- Leftover template files (`WeatherForecast.cs`, `WeatherForecastController.cs`) can be deleted.
- This started as a backend project; the frontend may be added here or alongside it.

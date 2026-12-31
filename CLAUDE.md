# Portfolio Builder — Project Context

> This file is the single source of truth for what this project is and how it's built.
> Claude Code reads it automatically each session. Keep it updated as the project grows.

## The Big Idea

> **Domain (decided Dec 2026): `junaidjavedjj.duckdns.org`** — a free DuckDNS subdomain (budget: 0 PKR/month),
> A-record → the Oracle VM `129.225.103.219`. The DuckDNS account token is a secret (it can repoint the
> domain): never commit it. Changing domain later = `PortfolioBuilder:BaseUrl` + the `*UrlBase` configs +
> an `UPDATE Portfolios SET PortfolioLink = REPLACE(...)` (links are stored with the full domain).

**Portfolio Builder** is a web app by **Junaid Javed** that does two things.
**Working name: "JJ website"** — use this name when talking about the site as a whole (its users,
"not a JJ website user", etc.).

1. **Showcases Junaid's own portfolio** at the site root (`junaidjavedjj.duckdns.org`) — who he is,
   where he's from, job experience, university & personal projects, and links to LinkedIn,
   Facebook, Instagram, and email.
2. **Lets any visitor "Build your own portfolio."** A visitor registers, logs in, uploads
   their CV, and an **LLM/AI API** parses the CV and generates a portfolio for them, published at
   `https://junaidjavedjj.duckdns.org/PortfolioBuilder/<username>`. They can then **edit** it, upload a
   **profile picture** (optional), and **save**. They can log back in later to edit, re-upload a
   new CV, or change the photo.

### Roles
- Every registered user has role **`user`** (lowercase).
- **Only Junaid** has role **`admin`** (assigned directly in the DB — there is deliberately no
  "register as admin" endpoint).
- When the **admin logs in**, he sees a table of all users: **Username, Full Name, Portfolio Link**,
  and can edit his own portfolio (which updates `junaidjavedjj.duckdns.org`).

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
- **Authentication module**, fully working — **cookie-based** (tokens never reach JavaScript):
  - `POST /api/Authentication/create-user` — register (validation below). Account starts
    **unconfirmed**; a confirmation email is sent.
  - `POST /api/Authentication/login` — sets `access_token` + `refresh_token` **httpOnly cookies**;
    body is only `{ username }`. **401** = bad credentials, **403** = email not confirmed.
  - `POST /api/Authentication/refresh-token` — no body; reads the `refresh_token` cookie, rotates
    both cookies, returns empty 200 (401 + cookies cleared if invalid). User is found **by token**.
  - `POST /api/Authentication/logout` — revokes the refresh token in the DB + clears the cookies.
  - `GET  /api/Authentication/me` — `[Authorize]`, returns `{ username, role }` (the SPA can't decode
    the token any more, so this is how it learns who is logged in).
  - `GET  /api/Authentication/csrf` — issues the CSRF tokens (see CSRF below).
  - `POST /api/Authentication/confirm-email` `{ token }` / `POST .../resend-confirmation` `{ email }`.
  - `GET  /api/Authentication/authenticated` and `/admin` — test endpoints.
- **JWT** access tokens (15 min) + **refresh tokens** (1 day, stored in DB, rotated on use).
  Signing: HMAC-SHA256, key/issuer/audience in `appsettings.json` under `AppSettings`.
  The JWT middleware reads the token from the `access_token` cookie via `JwtBearerEvents.OnMessageReceived`.
- **Auth cookies:** `HttpOnly; Secure; SameSite=Strict`. `access_token` at `Path=/`;
  `refresh_token` scoped to `Path=/api/Authentication` (sent only on auth calls). Cookie paths are
  **case-sensitive** — clients must call `/api/Authentication/...` with that exact casing, or the
  refresh cookie isn't attached. Deleting a cookie requires the **same Path** it was set with.
- **CSRF protection (ASP.NET Antiforgery, two-token pattern):** `GET /csrf` sets a hidden httpOnly
  `Antiforgery` cookie (cookie token) **and** a JS-readable `XSRF-TOKEN` cookie holding the **request
  token**. Clients echo `XSRF-TOKEN` in the `X-XSRF-TOKEN` header. A middleware in `Program.cs`
  validates POST/PUT/DELETE/PATCH, exempting "bootstrap" routes (login, create-user, refresh-token,
  forgot/reset-password, confirm-email, resend-confirmation, **logout**) — case-insensitive match.
  Tokens are bound to the logged-in user: fetch `/csrf` **after** login.
- **Same-origin by design:** in dev the Vite proxy forwards `/api` (and `/ImageUploads`) to the
  backend, so the browser only talks to `localhost:5173`. **CORS has been removed** — it isn't needed
  same-origin, and avoiding it lets cookies be `SameSite=Strict`.
- **Behind Caddy (reverse proxy):** `UseForwardedHeaders` runs FIRST in `Program.cs` and trusts
  `X-Forwarded-Proto`/`-For` from **loopback only**. Required: antiforgery throws (500) on any request it
  doesn't see as HTTPS, and Caddy forwards to the app over plain HTTP. So the app must listen on
  localhost only, and every request must come through Caddy.
- **Production = ONE app serving the React SPA.** `dotnet publish` runs the `PublishReactApp` target in
  the `.csproj` (`npm install` only if `node_modules` is missing, then `npm run build`) and copies
  `frontend/dist` into the **published** `wwwroot` (the source `wwwroot` is never touched). `Program.cs`
  ends with `app.Map("/api/{**rest}", ...)` → real 404 for unknown API URLs, then
  `MapFallbackToFile("index.html")` with `Cache-Control: no-cache` so React Router handles `/build`,
  `/PortfolioBuilder/<user>`, etc. Dev is unchanged (Vite on :5173). **Never use `npm ci` in the build:**
  it deletes `node_modules`, which fails on Windows (and wrecks the folder) while Vite is running.
- **Publish hygiene:** `dotnet publish` ignores `.gitignore`. The `.csproj` sets
  `CopyToPublishDirectory="Never"` for `appsettings.Development.json`, `API Key Groq.json`, the Postman
  collection, `frontend/**` and `wwwroot/ImageUploads/**`. Add any new local-only file there too.
- **Email confirmation**, fully working: new accounts have `EmailConfirmed = false`; a 24h token
  (`EmailConfirmation:TokenLifetimeHours`, hashed like the reset token) is emailed as a link to
  `EmailConfirmation:ConfirmUrlBase?token=...`; login is **blocked (403)** until confirmed; resend is
  anti-enumeration. Migration 06 marked all pre-existing users as confirmed.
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
    `<uploads root>/<username>/`, returns the public URL (root-relative, e.g.
    `/ImageUploads/<username>/<guid>.jpg`). username from JWT. **Uploads root** =
    `ImageUploadPath:RootPath` (production: `/var/lib/portfoliobuilder/uploads`, OUTSIDE the app so
    deploys can't wipe pictures) or, when empty (dev), `wwwroot/ImageUploads`. Resolved in ONE place,
    `HandleImageService.ResolveUploadsRoot`, which `Program.cs` also uses to serve that folder at
    `/ImageUploads` (`nosniff` + 1-year immutable cache). The URL never changes between environments.
  - `DELETE /api/Portfolio/DeleteImage?imageUrl=` — `[Authorize]`. Deletes one of the caller's OWN
    images: folder derived from the **JWT username** (not the request) and only `Path.GetFileName` of
    the input is used (kills IDOR + path traversal). Idempotent (missing file → still 204).
  - `IHandleImagesService`/`HandleImageService` is pure file storage (no DB, no Portfolio ID). Image
    URLs are stored inside the portfolio `Content` JSON via `EditPortfolio` (`photo`,
    `experience[i].image`, `projects[i].image`). Re-running CV generation **preserves `photo`** and
    **deletes the old per-item image files** (`experience`/`projects` images). It deletes them only
    **after** `SaveChangesAsync` succeeds, never touches the preserved photo, and a failed delete is
    logged without failing the request (the worst case is an orphan file, never a broken image).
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
- **Admin users API**, working (`AdminUserController` → `IAdminUserService`/`AdminUserService`):
  `GET /api/AdminUser/get-users` — `[Authorize(Roles = "admin")]`. Projects users (role `user`) to
  `UsersListDto` ({ TotalUsers, Users[] }) with `UserDetailsDto` — **DTOs only**, never the raw `User`
  entity. `PortfolioLink` via a `!= null ? ... : null` ternary (expression trees forbid `?.`).

### What's NEXT (backend) 🔜 — CURRENT FOCUS: Frontend (build-your-own flow)
The backend is essentially feature-complete for v1. Remaining work:
1. ~~**Frontend** cookie-auth + CSRF migration, email-confirmation and forgot/reset-password pages~~
   — ✅ DONE (Dec 2026, see `frontend/CLAUDE.md`). Not yet tested end-to-end in a browser.
2. **Hardening (later, pre-production):** rate-limit `forgot-password` / `resend-confirmation` /
   `login`, swap `Console.WriteLine` logging for `ILogger`, move storage to Cloudflare R2, move
   remaining secrets (JWT key, connection string, SMTP) to env vars, and point the `*UrlBase` configs
   at the real domain. Add an **orphan-image sweep job**: it deletes files in each user's
   `ImageUploads/<username>/` folder that their `Content` no longer references. That covers images
   uploaded in the editor and never saved, and images replaced without a `DeleteImage` call.

**DONE recently:** admin users API, image upload + delete (per-user folders), email-based password
reset, email confirmation (login blocked until confirmed), httpOnly-cookie auth, CSRF protection.

**Testing:** a Postman collection (`PortfolioBuilder.postman_collection.json`, gitignored) covers every
endpoint; it relies on Postman's cookie jar. For its CSRF pre-request script to work, `localhost` must
be in Postman's **Cookies → Domains Allowlist**.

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

- **Engine: SQLite** (migrated from SQL Server, Dec 2026). A single file, `Portfolio_Builder.db`, in the
  project root (gitignored, like `*.db-wal` / `*.db-shm`). Chosen because the free hosting VMs can't
  run SQL Server (ARM / 1 GB RAM) and 2 tables don't need a DB server. Provider package:
  `Microsoft.EntityFrameworkCore.Sqlite`; `Program.cs` uses `UseSqlite`.
- **Connection string:** `Data Source=Portfolio_Builder.db;Foreign Keys=True`. `Foreign Keys=True` is
  REQUIRED: SQLite ignores FKs (and so the cascade delete) unless each connection enables them. The
  relative path resolves against the working directory; production sets an absolute path through the
  `ConnectionStrings__DefaultConnection` env var.
- **Schema:** `Database/Sqlite/01_Schema.sql` (the source of truth, committed). `02_Data.local.sql` and
  `Portfolio_Builder_DBscripts.sql` hold real user data and are **gitignored, never commit them**. The old
  SQL Server scripts `Database/01-06*.sql` are history only.
- **SQLite rules the schema relies on (don't undo):**
  - Declared type names `GUID`, `DATEONLY`, `DATETIME`, `BOOLEAN` make the scaffolder produce
    `Guid` / `DateOnly` / `DateTime` / `bool`. (Plain `DATE` scaffolds as `DateTime`!)
  - `COLLATE NOCASE` on `Username`/`Email` keeps uniqueness + lookups case-insensitive (SQLite is
    case-sensitive by default; SQL Server wasn't).
  - Lengths, Gender/Role values, username format (`GLOB`), and `json_valid(Content)` are `CHECK`s.
  - **No DB-generated Ids:** the scaffold marks `Id` `ValueGeneratedNever`, so code MUST set
    `Id = Guid.NewGuid()` when creating a `User`/`Portfolio`. EF stores Guids as **uppercase** text.
  - WAL journal mode. **Never back up by copying the .db while the app runs**: use SQLite's backup API /
    `.backup`.
- **Tooling:** DB Browser for SQLite (SSMS equivalent). It holds changes in a transaction until
  **Write Changes**, and scripts run in it must not contain `BEGIN`/`COMMIT`.
- **Workflow:** edit `01_Schema.sql` (or write an `ALTER`) → apply in DB Browser → **Write Changes** →
  re-scaffold:
  `Scaffold-DbContext "Data Source=<full path>\Portfolio_Builder.db" Microsoft.EntityFrameworkCore.Sqlite -OutputDir Entities/Models -ContextDir Entities/Data -Context AppDbContext -Force -NoOnConfiguring`
- **Scaffold gotchas:** it **builds the project first**, so (a) never delete the generated files before
  scaffolding (`-Force` overwrites them), and (b) if code uses a column the entity lacks yet, hand-add
  the property first. Scaffolding while DB Browser has unwritten changes yields an **empty** context.

### `Users` table (the ACCOUNT)
`Id` (GUID PK, set in code), `FirstName`, `LastName`, `DateOfBirth` (DateOnly),
`Gender` (Male/Female/Prefer not to say), `Email` (unique), `Username` (unique, GitHub rules),
`PasswordHash`, `Role` (`user`/`admin`), `RefreshToken`, `RefreshTokenExpireTime`, `CreatedAt`,
`PasswordResetTokenHash`, `PasswordResetTokenExpiry`, `EmailConfirmed` (bool, default 0),
`EmailConfirmationTokenHash`, `EmailConfirmationTokenExpiry`.

### `Portfolios` table (the PUBLIC CONTENT) — 1 user → 0..1 portfolio
`Id` (GUID PK), `Username` (FK → Users.Username, unique), `FullName`, `PortfolioLink` (unique),
`CreatedAt`, `Headline` (the AI-generated title, editable), `Content` (TEXT, the portfolio
JSON — `json_valid`-checked), `UpdatedAt`. Deleting a user cascades to their portfolio.

---

## Code Conventions (match these)

- **Layered:** `Controller` (thin — HTTP only) → `Service` (interface + impl, business logic + DB)
  → `AppDbContext` (EF) → SQLite.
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
   - ✅ **Cookie auth + CSRF** — no tokens in JS. `AuthProvider` keeps `{ username, role }` in memory
     (restored via `/me`); `authFetch()` sends the CSRF header, refreshes once on 401, and on failure
     the user is sent to `/login`.
   - ✅ **Email confirmation** (`/confirm-email`, resend on login 403) and **forgot/reset password**.
3. ✅ Frontend talks to the backend same-origin through the Vite proxy (`/api`, `/ImageUploads`).

### Decisions (made)
- **Public share page is STATIC (read-only).** `/PortfolioBuilder/<username>` is what a user shares
  with people who are NOT JJ website users: no login, no edit controls, no dashboard chrome — just
  the portfolio. All editing happens only behind login on `/build`.
- **Token storage — httpOnly cookies (backend DONE, frontend migration TO BUILD).** JavaScript (and
  therefore any XSS bug) can never read the tokens. Chosen design: **same-origin via the Vite proxy**
  (not cross-origin `SameSite=None` + CORS credentials), so cookies can be `SameSite=Strict` and CORS
  isn't needed. CSRF is covered by `SameSite=Strict` + the antiforgery double-token. **Frontend migrated (Dec 2026).**

### Still-open decisions
- None blocking right now.

### Teaching preferences
- Junaid is revising HTML/CSS and learning JS/React from near-zero — explain new JS/DOM/React
  concepts, don't assume prior JS knowledge. Keep code readable so he can learn by reading it.

---

## Housekeeping
- Leftover template files (`WeatherForecast.cs`, `WeatherForecastController.cs`) can be deleted.
- This started as a backend project; the frontend may be added here or alongside it.

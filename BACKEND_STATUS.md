# Backend Status & Handoff — Portfolio Builder

> **For Claude Code / any dev picking up this backend.** Snapshot of what the
> ASP.NET Core Web API does today, how it's wired, and what's left. The full
> project vision lives in [`CLAUDE.md`](CLAUDE.md); this file is the backend's
> working status.

**Stack:** .NET 10 · ASP.NET Core Web API · EF Core (database-first) · SQL Server
· JWT auth · Groq LLM (OpenAI-compatible). API docs via Scalar at `/scalar/v1`
(`https://localhost:7036`).

---

## ✅ DONE

### 1. Authentication (fully working)
- `POST /api/Authentication/create-user` — register (validated)
- `POST /api/Authentication/login` — returns `{ accessToken, refreshToken }`
- `POST /api/Authentication/refresh-token` — rotates tokens
- `GET  /api/Authentication/Authenticated` — `[Authorize]` test
- `GET  /api/Authentication/Admin` — `[Authorize(Roles = "admin")]` test
- JWT access token **15 min**, refresh token **1 day** (DB-stored, rotated on use),
  HMAC-SHA256. Passwords hashed with `PasswordHasher<User>` (PBKDF2).
- Registration validation: unique username+email (case-insensitive), GitHub-style
  username rules, password strength, future-DOB rejection, HIBP breached-password
  check (fails open if HIBP is down).

### 2. Portfolio APIs (fully working)
All under `PortfolioController` → `PortfolioService` (`IPortfolioService`).
- `POST /api/Portfolio/CreatePortfolio` — `[Authorize]`. Creates the logged-in
  user's portfolio row; derives `FullName` from Users, builds `PortfolioLink`
  from username. One-per-user (DB-enforced). **username comes from the JWT**, never the body.
- `GET  /api/Portfolio/{username}` — `[AllowAnonymous]`. Public fetch. Returns
  `PortfolioResponseDto` with `Content` as **real nested JSON** (not an escaped string).
- `PUT  /api/Portfolio/EditPortfolio` — `[Authorize]`. Edits `Headline` + `Content`.
  **IDOR-proof**: the username is taken from the JWT, so a user can only edit their own.
- `POST /api/Portfolio/GenerateFromCv` — `[Authorize]`. **The headline feature.**
  Upload a CV PDF (multipart form field `file`) → extract text → LLM generates the
  portfolio → save. 10 MB cap, PDF-type validation, username from JWT.

### 3. CV → AI generation pipeline (fully working)
Pipeline: **upload PDF → PdfPig extracts text → Groq LLM → validate + normalize JSON → save**.
- **PDF text extraction:** `IPdfTextExtractor` / `PdfTextExtractor` using **PdfPig**
  (package id `PdfPig`, MIT, pure-managed, no native deps).
- **LLM:** `ICvParsingService` / `CvParsingService`. Calls **Groq** (`openai/gpt-oss-20b`,
  open-weight Apache-2.0) via the **OpenAI .NET SDK** pointed at Groq's
  OpenAI-compatible endpoint. Uses `json_object` response mode, `Temperature 0.2`,
  `MaxOutputTokenCount 8000`.
- **Robustness (important pattern):** we do NOT rely on strict `json_schema` mode
  (flaky on gpt-oss) and we **normalize instead of reject** — missing/null fields
  are backfilled with `""`/`[]` so any CV format succeeds. Validation only checks
  "is it valid JSON / an object".
- **Headline:** the LLM also produces a `headline`; `GenerateFromCvAsync` lifts it
  into the `Portfolio.Headline` column and removes it from `Content` (one source of truth).

### `Content` JSON shape (what the AI produces, saved to `Portfolios.Content`)
`headline` is pulled out into its own column; the rest is stored as JSON:
```json
{
  "bio": "string",
  "experience":  [{ "company": "", "role": "", "startDate": "", "endDate": "", "description": "" }],
  "projects":    [{ "name": "", "description": "", "technologies": [""], "url": "" }],
  "skills":      [{ "category": "", "items": [""] }],
  "education":   [{ "institution": "", "degree": "", "startDate": "", "endDate": "" }],
  "achievements": [""]
}
```

---

## 🔜 NEXT (not started)

1. **Admin users list** — `GET /api/Users` (`UsersController` + `UserService` +
   **`UserResponseDto`**), `[Authorize(Roles="admin")]`. Returns
   `{ Username, FullName, PortfolioLink }` for the admin table. **Never return the raw
   `User` entity** (it exposes `PasswordHash`/`RefreshToken`).
2. **Image uploads** — profile picture + per-project screenshots. One shared, strictly
   validated `[Authorize]` upload endpoint (type: jpg/png/webp, size cap, never trust the
   uploaded filename) → store (local `wwwroot` first, Azure Blob later) → save a DB reference.
3. **Frontend** (React 19 + Vite, in `/frontend`) — the build-your-own flow:
   register → login → upload CV → view/edit generated portfolio → save. **Claude is
   building the frontend** (see `frontend/CLAUDE.md`). Backend is ready for it.

---

## 🗄️ Database
- SQL Server, **`localhost`** (default instance), DB **`Portfolio_Builder`**.
- Schema scripts in `/Database` run in order: `01_Create_Users.sql`,
  `02_Create_Portfolios.sql`, `03_Promote_Admin.sql`, `04_Alter_Portfolios_AddContent.sql`.
- `Portfolios` table (1 user → 0..1 portfolio): `Id`, `Username` (FK→Users, unique),
  `FullName`, `PortfolioLink` (unique), `CreatedAt`, **`Headline`**, **`Content`**
  (NVARCHAR(MAX) + `ISJSON` check), **`UpdatedAt`**.
- **Workflow is database-first:** edit SQL → run in SSMS → re-scaffold EF model
  (`Scaffold-DbContext`). NOT code-first migrations.

## 🔐 Config & Secrets (read this before touching config)
- **`Groq:ApiKey` is in `appsettings.Development.json`** (which is **gitignored**),
  NOT in .NET user-secrets. User-secrets silently failed to load on this machine
  even with the explicit-ID overload. **Do not revert to user-secrets.** The key must
  **never** go in `appsettings.json` (that's committed).
- Non-secret Groq config in `appsettings.json`: `Groq:BaseUrl`
  (`https://api.groq.com/openai/v1`) and `Groq:Model` (`openai/gpt-oss-20b`).
- Provider-swappable by design: it's behind the OpenAI SDK, so switching to
  OpenRouter / Mistral later = config change, not a rewrite. To try better extraction,
  change `Groq:Model` to `openai/gpt-oss-120b`.

## 🧱 Conventions (match these)
- Layered: **Controller (thin, HTTP only) → Service (`I<Name>Service` + impl) →
  `AppDbContext` → SQL**. DTOs cross the API boundary; **entities stay internal**.
- File-scoped namespaces; primary constructors for DI. Roles are **lowercase**
  (`user`/`admin`) to match the DB CHECK constraint.

## ⚠️ Known gotchas
- **Re-scaffolding reintroduces `OnConfiguring`** in `AppDbContext.cs` with a hardcoded
  connection string (warning `CS1030`). Delete that `#warning` + `OnConfiguring` block
  after each scaffold — DI already supplies the connection string.
- **`API Key Groq.json`** at the repo root is now redundant (key lives in
  `appsettings.Development.json`) and is gitignored — safe to delete.
- Build errors `MSB3021/MSB3027` ("file is locked by Portfolio Builder") just mean the
  app is **running** — stop it (Shift+F5) before rebuilding. They are NOT code errors.
- Config/package/secret changes need a **full restart**, not Hot Reload (Hot Reload
  doesn't re-run `Program.cs`).

## ▶️ Run it
- Open in VS 2026 and F5/Ctrl+F5, or `dotnet run`. Needs SQL Server (`localhost`,
  DB `Portfolio_Builder`) and `Groq:ApiKey` set in `appsettings.Development.json`.
- Test the APIs via the Scalar UI at `https://localhost:7036/scalar/v1`.

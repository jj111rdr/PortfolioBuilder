/* ============================================================
   Portfolio Builder - Script 04: Add content to Portfolios (Hybrid model)
   Run AFTER 02_Create_Portfolios.sql.

   HYBRID STORAGE:
   - Queryable essentials stay as real columns (Username, FullName,
     PortfolioLink, CreatedAt) — fast for the admin list.
   - The AI-GENERATED BODY goes in one JSON column `Content`
     (NVARCHAR(MAX), up to ~2 GB; a portfolio is only a few KB).
   - `Headline` = a short tagline shown under the name.
   - `UpdatedAt` = last edit time (CreatedAt already exists).

   The Content column is nullable: a Portfolio row can be created first
   (empty) and filled in once the CV is processed by the AI.
   ============================================================ */

USE [Portfolio_Builder];
GO

-- 1. Short headline / tagline (optional, shown under the name).
IF COL_LENGTH(N'dbo.Portfolios', N'Headline') IS NULL
BEGIN
    ALTER TABLE dbo.Portfolios
        ADD Headline NVARCHAR(200) NULL;
END
GO

-- 2. The JSON body. Stored as NVARCHAR(MAX) — SQL Server keeps JSON as text.
--    (See the expected JSON shape in the comment block at the bottom.)
IF COL_LENGTH(N'dbo.Portfolios', N'Content') IS NULL
BEGIN
    ALTER TABLE dbo.Portfolios
        ADD Content NVARCHAR(MAX) NULL;
END
GO

-- 3. Guard: if Content is present, it MUST be valid JSON. The DB rejects
--    malformed JSON so a bad AI response can never be silently stored.
IF NOT EXISTS (
    SELECT 1 FROM sys.check_constraints
    WHERE name = N'CK_Portfolios_Content_IsJson'
)
BEGIN
    ALTER TABLE dbo.Portfolios
        ADD CONSTRAINT CK_Portfolios_Content_IsJson
        CHECK (Content IS NULL OR ISJSON(Content) = 1);
END
GO

-- 4. Last-updated timestamp (CreatedAt already exists from script 02).
IF COL_LENGTH(N'dbo.Portfolios', N'UpdatedAt') IS NULL
BEGIN
    ALTER TABLE dbo.Portfolios
        ADD UpdatedAt DATETIME2(3) NULL;
END
GO

/* ------------------------------------------------------------
   EXPECTED SHAPE of the `Content` JSON (the AI must output THIS;
   the frontend reads THIS). Mirrors the frontend data files so the
   two stay in sync:

   {
     "bio": "2-4 sentence summary",
     "experience": [
       { "role": "", "company": "", "location": "", "period": "",
         "highlights": ["", ""] }
     ],
     "projects": [
       { "name": "", "description": "", "tech": ["",""], "link": null }
     ],
     "skills": [
       { "category": "", "items": ["",""] }
     ],
     "education": [
       { "institution": "", "degree": "", "period": "", "result": "" }
     ],
     "achievements": [
       { "title": "", "detail": "" }
     ]
   }
   ------------------------------------------------------------ */

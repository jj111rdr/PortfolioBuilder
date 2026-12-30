-- =====================================================================
-- Portfolio Builder - SQLite schema (replaces the SQL Server scripts 01-06)
-- Run with:  sqlite3 Portfolio_Builder.db < 01_Schema.sql
-- =====================================================================
-- SQLite differences vs SQL Server, and how this script handles them:
--  * Only 5 storage classes (NULL, INTEGER, REAL, TEXT, BLOB). The declared
--    type names below (GUID, DATEONLY, DATETIME, BOOLEAN) are kept on purpose:
--    SQLite stores them as TEXT/INTEGER, but EF Core's scaffolder reads the
--    names and maps them back to Guid / DateOnly / DateTime / bool.
--  * NVARCHAR(n) lengths are NOT enforced by SQLite -> CHECK(length(..)).
--  * Comparisons are CASE-SENSITIVE by default (SQL Server's default collation
--    is case-insensitive) -> COLLATE NOCASE on Username/Email, so "Ali" and
--    "ali" stay one account and logins stay case-insensitive.
--  * No NEWSEQUENTIALID(): EF Core generates Guid keys in C# instead.
--  * ISJSON() -> json_valid().   LIKE '[^...]' -> GLOB.
--  * Foreign keys are only enforced when enabled per connection
--    (the app's connection string sets "Foreign Keys=True").
-- =====================================================================

PRAGMA journal_mode = WAL;   -- persistent: readers don't block the writer

CREATE TABLE Users (
    Id                           GUID     NOT NULL PRIMARY KEY,
    FirstName                    TEXT     NOT NULL CHECK (length(FirstName) BETWEEN 1 AND 100),
    LastName                     TEXT     NOT NULL CHECK (length(LastName)  BETWEEN 1 AND 100),
    DateOfBirth                  DATEONLY NOT NULL,
    Gender                       TEXT     NOT NULL CHECK (Gender IN ('Male', 'Female', 'Prefer not to say')),
    Email                        TEXT     NOT NULL COLLATE NOCASE CHECK (length(Email) <= 256),
    Username                     TEXT     NOT NULL COLLATE NOCASE
        CHECK (length(Username) BETWEEN 1 AND 39
               AND Username NOT GLOB '*[^0-9A-Za-z-]*'   -- only letters, digits, hyphen
               AND Username NOT GLOB '-*'                -- no leading hyphen
               AND Username NOT GLOB '*-'                -- no trailing hyphen
               AND Username NOT GLOB '*--*'),            -- no double hyphen
    PasswordHash                 TEXT     NOT NULL,
    Role                         TEXT     NOT NULL DEFAULT 'user' CHECK (Role IN ('user', 'admin')),
    RefreshToken                 TEXT     NULL,
    RefreshTokenExpireTime       DATETIME NULL,
    CreatedAt                    DATETIME NOT NULL,
    PasswordResetTokenHash       TEXT     NULL CHECK (length(PasswordResetTokenHash) <= 256),
    PasswordResetTokenExpiry     DATETIME NULL,
    EmailConfirmed               BOOLEAN  NOT NULL DEFAULT 0 CHECK (EmailConfirmed IN (0, 1)),
    EmailConfirmationTokenHash   TEXT     NULL CHECK (length(EmailConfirmationTokenHash) <= 256),
    EmailConfirmationTokenExpiry DATETIME NULL,
    CONSTRAINT UQ_Users_Email    UNIQUE (Email),
    CONSTRAINT UQ_Users_Username UNIQUE (Username)
);

CREATE TABLE Portfolios (
    Id            GUID     NOT NULL PRIMARY KEY,
    Username      TEXT     NOT NULL COLLATE NOCASE,
    FullName      TEXT     NOT NULL CHECK (length(FullName) <= 201),
    PortfolioLink TEXT     NOT NULL CHECK (length(PortfolioLink) <= 256),
    CreatedAt     DATETIME NOT NULL,
    Headline      TEXT     NULL CHECK (length(Headline) <= 200),
    Content       TEXT     NULL CHECK (Content IS NULL OR json_valid(Content)),
    UpdatedAt     DATETIME NULL,
    CONSTRAINT UQ_Portfolios_Username      UNIQUE (Username),
    CONSTRAINT UQ_Portfolios_PortfolioLink UNIQUE (PortfolioLink),
    CONSTRAINT FK_Portfolios_Users_Username FOREIGN KEY (Username)
        REFERENCES Users (Username) ON UPDATE CASCADE ON DELETE CASCADE
);

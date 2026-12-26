-- 06_Alter_Users_AddEmailConfirmation.sql
-- Adds email-confirmation support to the Users table.
--
-- EmailConfirmed               : false until the user clicks the link we email them.
-- EmailConfirmationTokenHash   : SHA-256 HASH of the confirmation token (never the token itself).
-- EmailConfirmationTokenExpiry : when the confirmation token stops working (e.g. 24h).

ALTER TABLE Users ADD
    EmailConfirmed               BIT           NOT NULL CONSTRAINT DF_Users_EmailConfirmed DEFAULT 0,
    EmailConfirmationTokenHash   NVARCHAR(256) NULL,
    EmailConfirmationTokenExpiry DATETIME2     NULL;
GO

-- Existing accounts pre-date this feature — mark them confirmed so no one
-- (including the admin + current test users) gets locked out of login.
UPDATE Users SET EmailConfirmed = 1;
GO

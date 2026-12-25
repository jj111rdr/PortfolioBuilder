-- 05_Alter_Users_AddPasswordReset.sql
-- Adds password-reset support to the Users table.
--
-- PasswordResetTokenHash   : the SHA-256 HASH of the reset token (never the token itself).
--                            If the DB leaks, these hashes are useless to an attacker.
-- PasswordResetTokenExpiry : when the reset token stops working (short-lived, e.g. 15 min).
--
-- Both are NULL when no reset is in progress. One active reset token per user at a time.

ALTER TABLE Users ADD
    PasswordResetTokenHash   NVARCHAR(256) NULL,
    PasswordResetTokenExpiry DATETIME2     NULL;
GO

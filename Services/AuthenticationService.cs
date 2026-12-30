using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Portfolio_Builder.Entities.Data;
using Portfolio_Builder.Entities.DTOs;
using Portfolio_Builder.Entities.Models;
using System.Globalization;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace Portfolio_Builder.Services;

public class AuthenticationService(AppDbContext context, IConfiguration configuration, IHttpClientFactory httpClientFactory, IEmailSender emailSender) : IAuthenticationService
{
    // ONE instance, shared by every method in this class.
    private static readonly PasswordHasher<User> PasswordHasher = new();
    public async Task<CreateUserResultDto> CreateUserAsync(CreateUserDto createUserDto)
    {
        if (createUserDto.DateOfBirth > DateOnly.FromDateTime(DateTime.UtcNow))
        {
            return CreateUserResultDto.Fail("Date of birth cannot be in the future.");
        }
        if (!Regex.IsMatch(createUserDto.Username, @"^(?=.{1,39}$)(?!-)(?!.*--)(?!.*-$)[A-Za-z0-9-]+$"))
        {
            return CreateUserResultDto.Fail("Invalid username format.");
        }
        if (!IsValidPassword(createUserDto.Password))
        {
            return CreateUserResultDto.Fail("Password must be at least 8 characters long and contain an uppercase, a lowercase, a digit, and a special character.");
        }
        if(await IsPasswordCompromisedAsync(createUserDto.Password))
        {
            return CreateUserResultDto.Fail("This is a very common password. Please choose a different password.");
        }
        // Both Username and Email are unique. Check each so we can tell the
        // user exactly which one is taken. (Comparison is case-insensitive
        // because of the default SQL Server collation.)
        if (await context.Users.AnyAsync(u => u.Username == createUserDto.Username))
        {
            return CreateUserResultDto.Fail("This username is already taken.");
        }

        if (await context.Users.AnyAsync(u => u.Email == createUserDto.Email))
        {
            return CreateUserResultDto.Fail("This email is already registered.");
        }
        var newUser = new User
        {
            Id = Guid.NewGuid(),
            FirstName = createUserDto.FirstName,
            LastName = createUserDto.LastName,
            DateOfBirth = createUserDto.DateOfBirth,
            Gender = createUserDto.Gender,
            Email = createUserDto.Email,
            Username = createUserDto.Username,
            Role = "user",
            CreatedAt = DateTime.UtcNow
        };

        newUser.PasswordHash = PasswordHasher.HashPassword(newUser, createUserDto.Password);

        // New accounts start UNCONFIRMED; we email a confirmation link and block
        // login until they click it.
        newUser.EmailConfirmed = false;
        var (confirmToken, confirmHash) = GenerateToken();
        newUser.EmailConfirmationTokenHash = confirmHash;
        var confirmLifetimeHours = configuration.GetValue<int>("EmailConfirmation:TokenLifetimeHours");
        newUser.EmailConfirmationTokenExpiry = DateTime.UtcNow.AddHours(confirmLifetimeHours > 0 ? confirmLifetimeHours : 24);

        context.Users.Add(newUser);
        await context.SaveChangesAsync();

        // Send AFTER saving. If the email send fails, the account still exists
        // (unconfirmed) and the user can use "resend confirmation" — so don't fail
        // registration over an SMTP hiccup.
        try
        {
            await SendConfirmationEmailAsync(newUser, confirmToken);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Confirmation email failed for {newUser.Email}: {ex.Message}");
        }

        return CreateUserResultDto.Success(newUser);
    }
    public async Task<(LoginOutcome Outcome, TokenResponseDto? Tokens)> AuthenticateAndLoginUserAsync(LoginUserDto loginUserDto)
    {
        var user = await context.Users.FirstOrDefaultAsync(u => u.Username == loginUserDto.Username);
        if (user is null
            || PasswordHasher.VerifyHashedPassword(user, user.PasswordHash, loginUserDto.Password) == PasswordVerificationResult.Failed)
        {
            return (LoginOutcome.InvalidCredentials, null);
        }
        // Block login until the user has confirmed their email address.
        if (!user.EmailConfirmed)
        {
            return (LoginOutcome.EmailNotConfirmed, null);
        }
        var token = CreateToken(user);
        var refreshToken = await GenerateAndSaveRefreshToken(user);
        var tokenResponse = new TokenResponseDto
        {
            AccessToken = token,
            RefreshToken = refreshToken
        };
        return (LoginOutcome.Success, tokenResponse);
    }
    string CreateToken(User user)
    {
        var userClaims = new[]
        {
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Email, user.Email),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
                configuration.GetValue<string>("AppSettings:Token")!));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var jwtToken = new JwtSecurityToken(
            issuer: configuration.GetValue<string>("AppSettings:Issuer"),
            audience: configuration.GetValue<string>("AppSettings:Audience"),
            claims: userClaims,
            expires: DateTime.UtcNow.AddMinutes(15),
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(jwtToken);
    }
    async Task<string> GenerateAndSaveRefreshToken(User user)
    {
        var refreshToken = GenerateRefreshToken();
        user.RefreshToken = refreshToken;
        user.RefreshTokenExpireTime = DateTime.UtcNow.AddDays(1);
        context.Users.Update(user);
        await context.SaveChangesAsync();
        return refreshToken;
    }
    string GenerateRefreshToken()
    {
        var randomNumber = new byte[32];
        using ( var randomNumberGenerated = RandomNumberGenerator.Create())
        {
            randomNumberGenerated.GetBytes(randomNumber);
            return Convert.ToBase64String(randomNumber);
        }
    }
    private static bool IsValidPassword(string password)
    {
        return !string.IsNullOrEmpty(password)
            && password.Length >= 8
            && Regex.IsMatch(password, @"[A-Z]")
            && Regex.IsMatch(password, @"[a-z]")
            && Regex.IsMatch(password, @"\d")
            && Regex.IsMatch(password, @"[^A-Za-z0-9]");
    }
    private async Task<bool> IsPasswordCompromisedAsync(string password)
    {
        try
        {
            using var sha1 = SHA1.Create();

            byte[] hashBytes = sha1.ComputeHash(
                Encoding.UTF8.GetBytes(password)
            );

            string hash = Convert.ToHexString(hashBytes);

            string prefix = hash[..5];
            string suffix = hash[5..];

            var client = httpClientFactory.CreateClient();

            client.DefaultRequestHeaders.Add( "Add-Padding","true");

            string response = await client.GetStringAsync($"https://api.pwnedpasswords.com/range/{prefix}");

            foreach (string line in response.Split('\n'))
            {
                var parts = line.Trim().Split(':');

                if (parts.Length == 2 &&
                    parts[0].Equals(suffix, StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }

            return false;
        }
        catch
        {
            // If the API call fails, we assume the password is not compromised.
            return false;
        }
    }

    // STEP 1 — the user asks for a reset link.
    // SECURITY: we return no success/failure signal to the caller here. The
    // controller always sends the same generic response whether or not the email
    // exists, so an attacker can't use this endpoint to discover which emails are
    // registered (account enumeration).
    public async Task ForgotPasswordAsync(string email)
    {
        var user = await context.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null)
        {
            return; // unknown email: do nothing, say nothing
        }

        // A long random token. This PLAINTEXT value goes in the email link; only
        // its HASH is stored, so a leaked DB can't be used to reset anyone.
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        user.PasswordResetTokenHash = Sha256Hex(token);

        var lifetimeMinutes = configuration.GetValue<int>("PasswordReset:TokenLifetimeMinutes");
        user.PasswordResetTokenExpiry = DateTime.UtcNow.AddMinutes(lifetimeMinutes > 0 ? lifetimeMinutes : 15);
        await context.SaveChangesAsync();

        var resetUrlBase = configuration.GetValue<string>("PasswordReset:ResetUrlBase");
        var resetLink = $"{resetUrlBase}?token={token}";

        var body = $"""
            <p>Hi {user.FirstName},</p>
            <p>We received a request to reset your Portfolio Builder password.
            Click the link below to choose a new one:</p>
            <p><a href="{resetLink}">Reset my password</a></p>
            <p>If the link above doesn't open, copy and paste this URL into your browser:</p>
            <p>{resetLink}</p>
            <p>This link expires in {(lifetimeMinutes > 0 ? lifetimeMinutes : 15)} minutes and can be used once.
            If you didn't request this, you can safely ignore this email.</p>
            """;

        await emailSender.SendAsync(user.Email, "Reset your Portfolio Builder password", body);
    }

    // STEP 2 — the user submits the token + a new password.
    public async Task<(bool Succeeded, string? Error)> ResetPasswordAsync(string token, string newPassword)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return (false, "Invalid or expired reset token.");
        }

        // Hash the incoming token and look it up — we never store or compare plaintext.
        var tokenHash = Sha256Hex(token);
        var user = await context.Users.FirstOrDefaultAsync(u => u.PasswordResetTokenHash == tokenHash);
        if (user is null || user.PasswordResetTokenExpiry is null || user.PasswordResetTokenExpiry < DateTime.UtcNow)
        {
            return (false, "Invalid or expired reset token.");
        }
        if (PasswordHasher.VerifyHashedPassword(user, user.PasswordHash, newPassword) != PasswordVerificationResult.Failed)
        {
            return (false, "New password cannot be the same as the old password.");
        }
        // Same strength + breach checks as registration — don't let a reset set a weak password.
        if (!IsValidPassword(newPassword))
        {
            return (false, "Password must be at least 8 characters long and contain an uppercase, a lowercase, a digit, and a special character.");
        }
        if (await IsPasswordCompromisedAsync(newPassword))
        {
            return (false, "This is a very common password. Please choose a different password.");
        }

        user.PasswordHash = PasswordHasher.HashPassword(user, newPassword);

        // Single-use: burn the token so the same link can't reset twice.
        user.PasswordResetTokenHash = null;
        user.PasswordResetTokenExpiry = null;

        // Revoke any existing session: if an attacker was logged in, this kicks them out.
        user.RefreshToken = null;
        user.RefreshTokenExpireTime = null;

        await context.SaveChangesAsync();
        return (true, null);
    }

    // Confirm an email address from the token in the registration email.
    public async Task<bool> ConfirmEmailAsync(string token)
    {
        if (string.IsNullOrWhiteSpace(token))
        {
            return false;
        }
        var tokenHash = Sha256Hex(token);
        var user = await context.Users.FirstOrDefaultAsync(u => u.EmailConfirmationTokenHash == tokenHash);
        if (user is null || user.EmailConfirmationTokenExpiry is null || user.EmailConfirmationTokenExpiry < DateTime.UtcNow)
        {
            return false;
        }

        user.EmailConfirmed = true;
        user.EmailConfirmationTokenHash = null;     // single-use
        user.EmailConfirmationTokenExpiry = null;
        await context.SaveChangesAsync();
        return true;
    }

    // Re-send the confirmation email. Same generic-response rule as forgot-password:
    // we reveal nothing about whether the email exists or is already confirmed.
    public async Task ResendConfirmationAsync(string email)
    {
        var user = await context.Users.FirstOrDefaultAsync(u => u.Email == email);
        if (user is null || user.EmailConfirmed)
        {
            return;
        }

        var (confirmToken, confirmHash) = GenerateToken();
        user.EmailConfirmationTokenHash = confirmHash;
        var confirmLifetimeHours = configuration.GetValue<int>("EmailConfirmation:TokenLifetimeHours");
        user.EmailConfirmationTokenExpiry = DateTime.UtcNow.AddHours(confirmLifetimeHours > 0 ? confirmLifetimeHours : 24);
        await context.SaveChangesAsync();

        await SendConfirmationEmailAsync(user, confirmToken);
    }

    private async Task SendConfirmationEmailAsync(User user, string token)
    {
        var confirmUrlBase = configuration.GetValue<string>("EmailConfirmation:ConfirmUrlBase");
        var confirmLink = $"{confirmUrlBase}?token={token}";

        var body = $"""
            <p>Hi {user.FirstName},</p>
            <p>Welcome to Portfolio Builder! Please confirm your email address to activate your account:</p>
            <p><a href="{confirmLink}">Confirm my email</a></p>
            <p>If the link above doesn't open, copy and paste this URL into your browser:</p>
            <p>{confirmLink}</p>
            <p><strong>If you did not create this account, someone may have used your email address by mistake.
            You can safely ignore this email, and we recommend reviewing the security of your email account.</strong></p>
            """;

        await emailSender.SendAsync(user.Email, "Confirm your Portfolio Builder email", body);
    }
    public async Task<TokenResponseDto?> ValidateAndRegenerateRefreshTokenAsync(string refreshToken)
    {
        if (string.IsNullOrEmpty(refreshToken)) return null;

        var user = await context.Users.FirstOrDefaultAsync(u => u.RefreshToken == refreshToken);
        if (user is null || user.RefreshTokenExpireTime < DateTime.UtcNow) return null;

        var token = CreateToken(user);
        var newRefreshToken = await GenerateAndSaveRefreshToken(user);
        return new TokenResponseDto { AccessToken = token, RefreshToken = newRefreshToken };
    }

    public async Task LogoutAsync(string refreshToken)
    {
        if (string.IsNullOrEmpty(refreshToken)) return;

        var user = await context.Users.FirstOrDefaultAsync(u => u.RefreshToken == refreshToken);
        if (user is null) return;

        user.RefreshToken = null;              // revoke server-side
        user.RefreshTokenExpireTime = null;
        await context.SaveChangesAsync();
    }
    // Fast hash for a HIGH-ENTROPY random token. (Passwords use slow PBKDF2 via
    // PasswordHasher; a 256-bit random token can't be brute-forced, so SHA-256 is right.)
    private static string Sha256Hex(string input)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
        return Convert.ToHexString(bytes);
    }

    // One place that makes a reset/confirmation token: a 256-bit random value (the
    // plaintext goes in the email) and its SHA-256 hash (what we store).
    private static (string Token, string Hash) GenerateToken()
    {
        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        return (token, Sha256Hex(token));
    }
}

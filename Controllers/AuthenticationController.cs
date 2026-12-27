using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Portfolio_Builder.Entities.DTOs;
using Portfolio_Builder.Services;
using System.Security.Claims;

namespace Portfolio_Builder.Controllers;

[Route("api/[controller]")]
[ApiController]
public class AuthenticationController(IAuthenticationService authenticationService) : ControllerBase
{
    private void SetAuthCookies(TokenResponseDto tokens)
    {
        Response.Cookies.Append("access_token", tokens.AccessToken, BuildCookie(DateTime.UtcNow.AddMinutes(15)));
        Response.Cookies.Append("refresh_token", tokens.RefreshToken, BuildCookie(DateTime.UtcNow.AddDays(1),"/api/Authentication"));
    }

    private void ClearAuthCookies()
    {

        Response.Cookies.Delete("access_token", BuildCookie(DateTime.UtcNow));
        Response.Cookies.Delete("refresh_token", BuildCookie(DateTime.UtcNow, "/api/Authentication"));
    }

    private static CookieOptions BuildCookie(DateTime expires) => new()
    {
        HttpOnly = true,                    // JS can't read it — the whole point
        Secure = true,                      // HTTPS only (localhost is exempt, so dev works)
        SameSite = SameSiteMode.Strict,     // not sent on cross-site requests — CSRF defense
        Expires = expires,
        Path = "/"
    };
    private static CookieOptions BuildCookie(DateTime expires, string path) => new()
    {
        HttpOnly = true,                    
        Secure = true,                      
        SameSite = SameSiteMode.Strict,     
        Expires = expires,
        Path = path
    };

    [HttpPost("create-user")]
    public async Task<IActionResult> CreateUser(CreateUserDto createUserRequest)
    {
        var result = await authenticationService.CreateUserAsync(createUserRequest);
        if (!result.Succeeded)
        {
            return Conflict(result.Error);   // 409 = the resource already exists
        }
        var message = $"Account created for {result?.User?.Username}. Please check your email and confirm your address before logging in.";
        return Ok(message);
    }
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginUserDto loginUserRequest)
    {
        var (outcome, tokens) = await authenticationService.AuthenticateAndLoginUserAsync(loginUserRequest);
        if(outcome == LoginOutcome.EmailNotConfirmed)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                "Please confirm your email address before logging in. " +
                "Check your inbox for the confirmation link.");
        }
        if (outcome != LoginOutcome.Success || tokens is null)
        {
            return Unauthorized("Invalid username or password.");
        }
        SetAuthCookies(tokens);
        return Ok(new { loginUserRequest.Username });
    }

    [AllowAnonymous]
    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken()
    {
        Request.Cookies.TryGetValue("refresh_token", out var refreshToken);
        var token = await authenticationService.ValidateAndRegenerateRefreshTokenAsync(refreshToken ?? "") ;
        if (token is null || token.AccessToken is null || token.RefreshToken is null)
        {
            ClearAuthCookies();
            return Unauthorized("Invalid or expired session.");
        }
        SetAuthCookies(token);
        return Ok("Refresh token generated.");
    }
    [AllowAnonymous]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        Request.Cookies.TryGetValue("refresh_token", out var refreshToken);
        await authenticationService.LogoutAsync(refreshToken ?? "");
        ClearAuthCookies();
        return Ok("Logged out.");
    }
    // Step 1 of reset. ALWAYS returns the same generic message (never reveals whether
    // the email exists) to prevent account enumeration.
    [AllowAnonymous]
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordDto request)
    {
        try
        {
            await authenticationService.ForgotPasswordAsync(request.Email);
        }
        catch (Exception ex)
        {
            // Log, but DON'T change the response — a failure here must not leak that
            // the email existed (or that sending was even attempted).
            Console.WriteLine($"Forgot-password error: {ex.Message}");
        }
        return Ok("If an account with that email exists, a password reset link has been sent.");
    }

    // Step 2 of reset. The token comes from the emailed link; validates + sets the new password.
    [AllowAnonymous]
    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordDto request)
    {
        var (succeeded, error) = await authenticationService.ResetPasswordAsync(request.Token, request.NewPassword);
        if (!succeeded)
        {
            return BadRequest(error);
        }
        return Ok("Your password has been reset. You can now log in with your new password.");
    }

    // Confirm an email from the registration link's token. Activates the account.
    [AllowAnonymous]
    [HttpPost("confirm-email")]
    public async Task<IActionResult> ConfirmEmail(ConfirmEmailDto request)
    {
        var confirmed = await authenticationService.ConfirmEmailAsync(request.Token);
        if (!confirmed)
        {
            return BadRequest("This confirmation link is invalid or has expired. Request a new one.");
        }
        return Ok("Your email is confirmed. You can now log in.");
    }

    // Re-send the confirmation email. Generic response (anti-enumeration).
    [AllowAnonymous]
    [HttpPost("resend-confirmation")]
    public async Task<IActionResult> ResendConfirmation(ResendConfirmationDto request)
    {
        try
        {
            await authenticationService.ResendConfirmationAsync(request.Email);
        }
        catch (Exception ex)
        {
            Console.WriteLine($"Resend-confirmation error: {ex.Message}");
        }
        return Ok("If an unconfirmed account with that email exists, a new confirmation link has been sent.");
    }
    [AllowAnonymous]
    [HttpGet("CSRF")]
    public IActionResult GetCSFRToken([FromServices] IAntiforgery antiforgery)
    {
        var tokens = antiforgery.GetAndStoreTokens(HttpContext);
        Response.Cookies.Append("XSRF-TOKEN", tokens.RequestToken!,
            new CookieOptions
            {
                HttpOnly = false,               // JS must read it to send in the header
                Secure = true,                  // HTTPS only (localhost is exempt, so dev works)
                SameSite = SameSiteMode.Strict, // not sent on cross-site requests — CSRF defense
                Path = "/"
            });
        return Ok("CSRF token set in cookie.");
    }
    #region Auhtication End Points
    // Protected: requires a valid JWT. Proves the whole auth loop works.
    [Authorize]
    [HttpGet("authenticated")]
    public IActionResult AuthenticatedOnlyEndpoint()
    {
        // These come from the token's claims (set in CreateToken).
        var username = User.Identity?.Name;
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        return Ok($"You are authenticated as {username} (role: {role}).");
    }
    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
        return Ok(new
        {
            username = User.Identity?.Name,
            role = User.FindFirst(System.Security.Claims.ClaimTypes.Role)?.Value
        });
    }
    [Authorize(Roles = "admin")]
    [HttpGet("admin")]
    public IActionResult AdminOnlyEndpoint()
    {
        return Ok("You are an admin.");
    }
    #endregion
}

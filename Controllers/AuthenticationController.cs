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
    [HttpPost("create-user")]
    public async Task<IActionResult> CreateUser(CreateUserDto createUserRequest)
    {
        var result = await authenticationService.CreateUserAsync(createUserRequest);
        if (!result.Succeeded)
        {
            return Conflict(result.Error);   // 409 = the resource already exists
        }
        var message = $"User created successfully with username:{result?.User?.Username} on {result?.User?.CreatedAt.ToString("yyyy-MM-dd HH:mm:ss")}";
        return Ok(message);
    }
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginUserDto loginUserRequest)
    {
        var tokenResponse = await authenticationService.AuthenticateAndLoginUserAsync(loginUserRequest);
        if (tokenResponse == null)
        {
            return Unauthorized("Invalid username or password.");
        }
        return Ok(tokenResponse);
    }

    [AllowAnonymous]
    [HttpPost("refresh-token")]
    public async Task<ActionResult<TokenResponseDto>> RefreshToken(RefreshTokenRequestDto request)
    {
        var token = await authenticationService.ValidateAndRegenerateRefreshTokenAsync(request);
        if (token is null || token.AccessToken is null || token.RefreshToken is null)
        {
            return BadRequest("Invalid refresh token.");
        }
        return Ok(token);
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

    [Authorize(Roles = "admin")]
    [HttpGet("admin")]
    public IActionResult AdminOnlyEndpoint()
    {
        return Ok("You are an admin.");
    }
    #endregion
}

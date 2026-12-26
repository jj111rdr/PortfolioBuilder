using Portfolio_Builder.Entities.DTOs;

namespace Portfolio_Builder.Services;

public interface IAuthenticationService
{
    Task<CreateUserResultDto> CreateUserAsync(CreateUserDto createUserDto);
    Task<(LoginOutcome Outcome, TokenResponseDto? Tokens)> AuthenticateAndLoginUserAsync(LoginUserDto loginUserDto);
    Task ForgotPasswordAsync(string email);
    Task<(bool Succeeded, string? Error)> ResetPasswordAsync(string token, string newPassword);
    Task<bool> ConfirmEmailAsync(string token);
    Task ResendConfirmationAsync(string email);
    Task<TokenResponseDto?> ValidateAndRegenerateRefreshTokenAsync(string refreshToken);
    Task LogoutAsync(string refreshToken);
}
    
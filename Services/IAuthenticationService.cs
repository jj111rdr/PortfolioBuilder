using Portfolio_Builder.Entities.DTOs;

namespace Portfolio_Builder.Services;

public interface IAuthenticationService
{
    Task<CreateUserResultDto> CreateUserAsync(CreateUserDto createUserDto);
    Task<TokenResponseDto?> AuthenticateAndLoginUserAsync(LoginUserDto loginUserDto);
    Task<TokenResponseDto?> ValidateAndRegenerateRefreshTokenAsync(RefreshTokenRequestDto refreshTokenRequestDto);
    Task ForgotPasswordAsync(string email);
    Task<(bool Succeeded, string? Error)> ResetPasswordAsync(string token, string newPassword);
}
    
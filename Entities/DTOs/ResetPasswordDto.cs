namespace Portfolio_Builder.Entities.DTOs;

// Step 2 of reset: the user submits the token (from the emailed link) plus the
// new password they want to set.
public class ResetPasswordDto
{
    public string Token { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}
